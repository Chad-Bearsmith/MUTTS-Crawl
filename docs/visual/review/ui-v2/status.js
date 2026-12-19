// All coordinates inside this module are on the 140 by 270 logical panel.
// A strip occupies [8,132). The label (or combat diamond) begins at 12.
// Right-aligned ink ends at 128, leaving room for its one-cell shadow.
const stripBox = Object.freeze({ left: 8, width: 124, height: 14, label: 12, value: 128, baseline: 3 })

// The approved leather has its inner seams at 8 and 133. Align those two seams
// at 7 and 132 before painting controls, preserving the frame and native pixels.
function panelLining(copy) {
  if (copy.width !== 140 || copy.height !== 270) throw Error('Expected one full side panel')
  for (let y = 0; y < 270; y++) {
    const start = y * 140
    copy.p.copyWithin(start + 4, start + 5, start + 138)
  }
  return copy
}

function stripRows(y, draw, paint, label, value, edge, base, tint, leftInk, rightInk) {
  const { left, width, height, baseline } = stripBox
  draw(left, y, width, height, edge)
  draw(left + 1, y + 1, width - 2, height - 2, base)
  if (tint != null) draw(left + 1, y + 1, 66, height - 2, tint)
  paint(label, stripBox.label, y + baseline, leftInk, 0, 61)
  paint(value, stripBox.value, y + baseline, rightInk, 1, 52)
}

function band(r, text, measure, y, state, amount, foreground, gold, tint, base) {
  const deploy = state.action
  const label = deploy || (state.defeated ? 'Defeated' : state.damage ? 'Wounded' : 'Not Wounded')
  const value = deploy ? amount + ' AP' : balance(amount, measure, 104)
  stripRows(
    y / 2,
    (x, y, w, h, c) => r(680 + 2 * x, 2 * y, 2 * w, 2 * h, c),
    (s, x, y, c, side, max) => text(s, 680 + 2 * x, 2 * y, c, false, side, 2, 2 * max),
    label,
    value,
    '#170f22',
    base,
    tint,
    foreground,
    gold
  )
}
