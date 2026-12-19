"""Optional portable report. Use openpyxl to generate and verify the workbook."""
from pathlib import Path
import csv
import json
import sys
import textwrap
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter as col
from openpyxl.worksheet.properties import PageSetupProperties

base = Path(__file__).resolve().parent
out = Path(sys.argv[1])
book = Workbook()
book.remove(book.active)
book.properties.title = 'MUTTS Crawl · Asset Coverage Audit'
book.properties.creator = 'MUTTS Crawl'
navy, teal, ink = '272137', '126662', '251E38'
palette = {'Connect': 'D5F2E8','Reconcile': 'FFE4B4','Review': 'E9DFFB','Verify': 'D6ECFA'}
checks = {}


def read(name):
    with (base/name).open() as f:
        return list(csv.DictReader(f))


def sheet(title,note,headers,widths,rows,frozen=1):
    sh = book.create_sheet(title)
    sh.sheet_view.showGridLines = False
    sh.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
    sh.sheet_properties.tabColor = teal if len(checks)%2 else '784A68'
    sh.sheet_view.zoomScale = 85
    sh.page_setup.orientation = 'landscape'
    sh.page_setup.fitToWidth = 1
    sh.page_setup.fitToHeight = 0
    sh.print_title_rows = '1:4'
    sh.freeze_panes = col(frozen+1)+'5'
    for j,w in enumerate(widths,1):
        sh.column_dimensions[col(j)].width = w
    for line,caption,fill,fg,sz in [(1,'MUTTS CRAWL     /     '+title.upper(),navy,'FFDA98',17),
                                    (2,note,'E8E6EF',ink,11)]:
        sh.merge_cells(start_row=line,start_column=1,end_row=line,end_column=len(headers))
        c=sh.cell(line,1,caption)
        c.font=Font(name='Calibri',size=sz,bold=line==1,color=fg)
        c.fill=PatternFill('solid',fgColor=fill)
        c.alignment=Alignment(vertical='center',indent=1,wrap_text=True)
        sh.row_dimensions[line].height=36
    sh.row_dimensions[3].height=6
    sh.row_dimensions[4].height=29
    for j,key in enumerate(headers,1):
        c=sh.cell(4,j,key)
        c.fill=PatternFill('solid',fgColor=teal)
        c.font=Font(name='Calibri',size=11,bold=True,color='FFFFFF')
        c.alignment=Alignment(vertical='center',indent=1,wrap_text=True)
    for i,row in enumerate(rows,5):
        assert len(row)==len(widths)==len(headers)
        lines=1
        for j,(v,w) in enumerate(zip(row,widths),1):
            mono=len(str(v))==64 and ' ' not in str(v)
            c=sh.cell(i,j,v)
            c.font=Font(name='Consolas' if mono else 'Calibri',size=10 if mono else 11,
                        color=ink,bold=j==1 or v in palette)
            c.fill=PatternFill('solid',fgColor=palette.get(v,'F3F1F7' if i%2==0 else 'FFFFFF'))
            c.alignment=Alignment(vertical='center',horizontal='left',wrap_text=True,indent=1)
            lines=max(lines,sum(max(1,len(textwrap.wrap(t,max(5,int(w*.87-3))))) for t in str(v).split('\n')))
        sh.row_dimensions[i].height=lines*16+12
    sh.auto_filter.ref='A4:'+col(len(widths))+str(len(rows)+4)
    checks[title]=len(rows)
    return sh


p=json.loads((base/'journey.json').read_text())['probes']
g=p['reviewGeometry']
overview=[
 ['First step','Generated dungeon floor','Reconcile','Test one blocked destination, reachable valve, return route and camera bounds before wiring the full Journey.'],
 ['Terrain','1,049 generated floors','Reconcile','Every floor allowed a dry bypass. The approved demonstration could adapt 353. See Dungeon Tests for reproducible examples.'],
 ['Source recovery','7 themes','Reconcile','Secure Riverside Plaza and Ember Foundry leather from 06c v6, plus the reviewed bitmap type and travel tools. Filter Review Inputs by package.'],
 ['Cast','72 models and 29 creature appearances','Reconcile','All 101 poses and crops verified. Six Independent-eligible families have only one drawing. Use original colors. Do not reinstate C19 or A2 and A3.'],
 ['Privacy','Enemy inspection','Reconcile','Remove Enemy catalog and tier disclosure from retained UI. Keep legal Reaction information.'],
 ['Interface','4 treatments','Review','Review Journey Menu, Bestiary, combat decisions, and outcomes. Filter Journey by First action to see the details.'],
 ['Flow','62 state keys','Verify','Rows mark the first remaining action. They are not individual test results. Review the five rule inputs not explicitly emitted by the decision picker.'],
 ['Scope','52 local manifests','Connect','The 787 files plus 11 Source Grid entries include proofs, references and superseded materials. Use exact sources and the approved revision order.'],
 ['Audio','6 loops, 3 cues and 6 effects','Connect','Trigger completion at the dungeon objective. A Boss is absent from 337 of 512 sampled dungeons. Test sound on actual devices.'],
 ['Limits','Pre-integration only','Verify','No live playtest or deployment. The headless tests and static coverage checks cannot establish device or end-to-end readiness.']]
sheet('Read First','Pre-integration audit   /   The approved cast and places cover the pilot. Start with generated floors and the source inventory.',
      ['Area','Evidence','First action','Decision or next check'],[22,33,19,83],overview)
rows=read('coverage.csv')
sheet('Journey','Filter First action to isolate the four interface reviews. Each state key refers to a literal in the engine or panel definitions.',
      ['ID','Journey surface','First action','Remaining work','Evidence group','Project files','State keys'],
      [8,31,18,68,33,38,34],
      [[r['ID'],r['Journey surface'],r['First action'],r['Remaining work'],*[r[k].strip().replace(' ','\n') for k in ['Approved evidence','Engine source','State keys']]] for r in rows],2)
sheet('Dungeon Tests','First visits on seeds 0–255. Surface risk overlaps layout rejection. The two counts must not be added.',
      ['Treatment','Floors','Accepted','Rejected','Surface risk','Example','Test boundary'],[23,12,15,15,19,25,50],
      [[name,*[g[k][id] for k in ['floorTotals','fit','rejected','overflow']],f"Seed {g['firstExamples'][id]['seed']} • floor 1", 'Room-centre viewport and the gallery helper, before 8 px collision validation.']
        for id,name in [('Belfry','Flooded Belfry'),('Moonlit','Moonlit Belfry'),('Kiln','Sunken Kiln')]]
      +[['Total',p['floors'],*[sum(g[k].values()) for k in ['fit','rejected','overflow']],'All first visits','No floor hid a room or site behind water in the current generator.']])
for title,note,file,widths in [
    ('Drawings','128×128 stance and 64×64 crop. Lift is already painted. Repeated base keys indicate distinct drawings.','drawings.csv',[18,18,16,23,21,20,54,54,14,14,10,80,80]),
    ('File Inventory','Approved-folder inventory and Source Grid. Reference files and earlier room studies must stay outside the build.','files.csv',[64,23,16,80,38]),
    ('Review Inputs','Selected exports checked by digest. A blank match means no identical file in the compared project sets. This includes review-only material.','review-inputs.csv',[24,53,80,64])]:
    data=read(file)
    sheet(title,note,[x.replace('_',' ').title().replace('Sha256','SHA-256') for x in data[0]],widths,
          [[int(v) if k in ('bytes','crop_x','crop_y','lift') else v for k,v in row.items()] for row in data])
book.save(out)
reopened=load_workbook(out,read_only=True)
for name,n in checks.items():
    assert reopened[name].max_row==n+4
    assert all(cell.data_type!='f' for row in reopened[name] for cell in row)
print(checks)
reopened.close()
