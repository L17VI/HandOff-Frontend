import { photoSource } from '../../../shared/api/photos'
import type { ImgHTMLAttributes } from 'react'
import { placeholder } from '../api/catalog'

export function EquipmentImage({ alt = '', ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  return (
    <img
      {...props}
      src={props.src ? photoSource(props.src) : undefined}
      alt={alt}
      onError={(event) => {
        if (event.currentTarget.getAttribute('src') !== placeholder) {
          event.currentTarget.src = placeholder
        }
      }}
    />
  )
}
