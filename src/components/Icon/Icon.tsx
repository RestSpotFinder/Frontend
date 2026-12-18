import { SVGProps } from 'react'
import { ICON_PATHS, IconName } from './iconPaths'

export type { IconName }

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName
  size?: number
  /** 있으면 스크린 리더가 읽는 이름. 없으면 꾸밈으로 숨긴다 */
  label?: string
}

const Icon = ({
  name,
  size = 20,
  label,
  strokeWidth = 2,
  ...rest
}: IconProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    role={label ? 'img' : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : true}
    {...rest}
  >
    <path d={ICON_PATHS[name]} />
  </svg>
)

export default Icon
