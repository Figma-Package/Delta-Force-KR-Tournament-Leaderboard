import clsx from 'clsx'

/** 아이콘만 있는 단추. label은 화면 낭독기와 마우스를 올렸을 때의 설명으로 씁니다. */
export default function IconButton({ icon: Icon, label, className, ...rest }) {
  return (
    <button
      type="button"
      className={clsx('btn icon', className)}
      aria-label={label}
      title={label}
      {...rest}
    >
      <Icon />
    </button>
  )
}
