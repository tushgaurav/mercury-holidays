export const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
export const all = (selector: string) => document.querySelectorAll<HTMLElement>(selector)
