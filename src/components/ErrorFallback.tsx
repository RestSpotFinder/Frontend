import Icon from '@/components/Icon/Icon'
import { ERROR_COPY } from '@/lib/routeView'

/** 화면을 그리다 오류가 났을 때 보여 준다. 새로고침으로 다시 시작한다 */
const ErrorFallback = () => (
  <div
    role="alert"
    className="flex h-dvh flex-col items-center justify-center px-8 text-center"
  >
    <span className="bg-bg-weak text-fg-muted flex size-12 items-center justify-center rounded-full">
      <Icon name="warning" size={24} />
    </span>
    <h2 className="mt-4 text-lg leading-6 font-bold">
      {ERROR_COPY.server.title}
    </h2>
    <p className="text-fg-muted mt-1 text-sm leading-5">
      {ERROR_COPY.server.body}
    </p>
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="pressable bg-bg-weak mt-5 h-10 rounded-lg px-4 text-sm font-bold hover:bg-[#e9ebee]"
    >
      새로고침
    </button>
  </div>
)

export default ErrorFallback
