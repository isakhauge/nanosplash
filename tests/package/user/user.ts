import { useNs } from 'nanosplash'

const ns = useNs({ showDelay: 150, minDuration: 400 })
window.ns = ns

export const id: number | null = ns.show('Loading', '#app')
export const job: Promise<number> = ns.show(['Loading', async () => 1])
ns.hide('*')

// @ts-expect-error The container must be an element or a selector
ns.show('Loading', 1)
// @ts-expect-error The id is a number or null, not any
export const text: string = ns.show('Loading')
