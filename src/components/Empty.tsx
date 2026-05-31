import { cn } from '@/lib/utils'

// Empty component
export default function Empty() {
  return (
    <div className={cn('flex h-full items-center justify-center text-zinc-500 text-sm')}>暂无内容</div>
  )
}
