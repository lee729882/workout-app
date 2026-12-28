// 런닝머신 설명 글을 막대그림으로 바꾸는 도우미
export interface Leg { run: boolean; min: number }

/** 런닝머신 설명 글에서 걷기·뛰기 순서를 뽑아요 (막대그림용). 못 읽으면 빈 목록 */
export function legsOf(lines: string[] = []): Leg[] {
  const legs: Leg[] = []
  const mins = (a?: string, b?: string) => Number(a ?? 0) + Number(b ?? 0) / 60
  for (const line of lines) {
    const loop = line.match(/(걷기|뛰기) (?:(\d+)분)? ?(?:(\d+)초)? ?\+ (걷기|뛰기) (?:(\d+)분)? ?(?:(\d+)초)? ?× (\d+)번(?: → 걷기 (\d+)분)?/)
    if (loop) {
      for (let i = 0; i < Number(loop[7]); i++) {
        legs.push({ run: loop[1] === '뛰기', min: mins(loop[2], loop[3]) }, { run: loop[4] === '뛰기', min: mins(loop[5], loop[6]) })
      }
      if (loop[8]) legs.push({ run: false, min: Number(loop[8]) })
      continue
    }
    const warm = line.match(/(?:준비|정리): 걷기 (\d+)분/)
    if (warm) legs.push({ run: false, min: Number(warm[1]) })
  }
  return legs.some((l) => l.run) ? legs : []
}
