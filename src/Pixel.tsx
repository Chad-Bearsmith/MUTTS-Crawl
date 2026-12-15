import { nativePixels, type Icon } from './pixels.ts'
import { emblem } from './art.ts'

const icons = new Map<Icon, string>()
export function Pixel({ id }: { id: Icon }) {
  if (!icons.has(id)) icons.set(id, emblem(id).toDataURL())
  return (
    <img
      data-icon={id}
      src={icons.get(id)}
      width={nativePixels.icon[0]}
      height={nativePixels.icon[1]}
      alt=""
      draggable={false}
    />
  )
}
