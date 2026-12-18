import { Dumbbell } from 'lucide-react';

/** 动作演示图:有 mediaUrl 就显示图片,否则显示占位 */
export function ExerciseImage({
  mediaUrl,
  name,
  className,
}: {
  mediaUrl?: string | null;
  name: string;
  className?: string;
}) {
  if (mediaUrl) {
    return (
      <img
        src={mediaUrl}
        alt={`${name} 动作演示`}
        loading="lazy"
        className={`rounded-2xl object-cover ${className ?? ''}`}
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center rounded-2xl bg-paper-deep text-ink-muted ${className ?? ''}`}
    >
      <Dumbbell size={22} />
    </div>
  );
}
