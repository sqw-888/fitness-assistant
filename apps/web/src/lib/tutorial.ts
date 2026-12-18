/** 动作教学视频:B站搜索链接,或用预置的精选链接 */
export function tutorialSearchUrl(name: string): string {
  return `https://search.bilibili.com/all?keyword=${encodeURIComponent(`${name} 教程`)}`;
}

export function tutorialUrl(name: string, videoUrl?: string | null): string {
  return videoUrl || tutorialSearchUrl(name);
}
