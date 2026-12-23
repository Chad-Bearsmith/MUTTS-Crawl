"""Validate pairs against the archived defended comparison, then export the review."""
import csv
import json
import sys
from math import ceil
from pathlib import Path
from statistics import mean, median

root = Path('.artifacts/review58')
with open(sys.argv[1], encoding='utf-8-sig') as source:
    prior = {
        int(row['encounter']): row for row in csv.DictReader(source)
        if row['sample'] in ('world', 'guardian')
    }
assert len(prior) == 3328


def read(arm):
    matches = {}
    for trial in map(json.loads, (root / (arm + '.jsonl')).read_text().splitlines()):
        # Original work grouped by seed, this run groups by power band.
        i = trial['id']
        n = i if i >= 2496 else (i // 64 % 3) * 832 + i // 192 * 64 + i % 64
        p = prior[n]
        assert n not in matches and not trial.get('error'), trial
        if trial['outcome'] == 'cap':
            # Repeat the same encounter and deployment with a longer time limit.
            replay = root / f'{arm}-{i}-default.jsonl'
            assert replay.exists(), f'Rerun REVIEW_JOB={i} ROUND_LIMIT=2500 node scripts/review58/pacing.mjs {arm}'
            completed = json.loads(replay.read_text())
            assert completed['id'] == i and completed['steps'] > trial['steps']
            trial = completed
        assert trial['outcome'] in ('won', 'defeat'), trial
        for key in ('seed', 'BP', 'player', 'group', 'enemy', 'zone', 'place', 'specialist'):
            field = {'BP': 'bp', 'enemy': 'tier', 'specialist': 'rival'}.get(key, key)
            assert str(trial.get(field, '')) == p[key], (n, key, trial.get(field), p[key])
        assert (trial['role'] == 'final') == (p['sample'] == 'guardian')
        assert trial['power'] == float(p['player_power'])
        matches[n] = trial
    return matches


def write(name, rows):
    fields = dict.fromkeys(key for row in rows for key in row)
    with (root / name).open('w', encoding='utf-8-sig', newline='') as out:
        writer = csv.DictWriter(out, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)


def summarize(rows, arm):
    # The mean includes long fights, including any extended replays.
    rounds = [int(p[arm + '_round']) for p in rows]
    outcomes = [p[arm + '_outcome'] for p in rows]
    data = {
        'mean': round(mean(rounds), 6),
        'median': median(rounds),
        'p90': sorted(rounds)[ceil(len(rounds) * .90) - 1],
        'round1_pct': round(100 * mean(n == 1 for n in rounds), 2),
        'round1_losses': sum(n == 1 and result != 'won' for n, result in zip(rounds, outcomes)),
        'win_pct': round(100 * outcomes.count('won') / len(rows), 2),
        'longest': max(rounds),
        'extended': sum(n > 500 for n in rounds),
    }
    return {arm + '_' + k: v for k, v in data.items()}


current = read('matched')
assert current.keys() == prior.keys()
move = read('move')
assert len(move) == 1152
assert len({x['player'] for x in move.values()}) == 24
rows = []
for n, p in sorted(prior.items()):
    row = {k: p[k] for k in (
        'encounter', 'sample', 'BP', 'player_power', 'player', 'dual_ready',
        'automatic_innate', 'ready_skills', 'seed', 'enemy', 'group', 'specialist',
        'place', 'zone', 'x3_round', 'x3_outcome', 'x5_round', 'x5_outcome',
    )}
    for key, arm in [('srd42', current), ('auto_move', move)]:
        for field in ('round', 'outcome', 'picks', 'uses', 'first', 'automatic'):
            row[key + '_' + field] = arm.get(n, {}).get(field, '')
    rows.append(row)
write('matches.csv', rows)
bands = sorted(set(p['BP'] for p in rows), key=float)
report = []
for sample in ('world', 'guardian'):
    for label in ('dual_ready', 'movement'):
        subset = [
            p for p in rows if p['sample'] == sample and
            (p['dual_ready'] == 'True' if label == 'dual_ready' else p['auto_move_round'] != '')
        ]
        for band in ['All', '200+', *bands]:
            chosen = [
                p for p in subset
                if band == 'All' or (band == '200+' and float(p['BP']) >= 200) or p['BP'] == band
            ]
            if not chosen:
                continue
            summary = {'sample': sample, 'cohort': label, 'BP': band, 'matches': len(chosen)}
            for key in ('x3', 'x5', 'srd42', 'auto_move'):
                if key == 'auto_move' and label != 'movement':
                    continue
                summary.update(summarize(chosen, key))
            report.append(summary)
            if band in ('All', '200+'):
                print(summary)
write('summary.csv', report)
