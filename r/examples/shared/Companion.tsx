'use client'

import type { RuntimeAdapter, Scope } from '@companion-kit/core'
import { scopeKey } from '@companion-kit/core'
import { CompanionProvider, FloatingCompanion } from '@companion-kit/react'

/** Keep the runtime in the owner of the thread, outside each surface. */
export function RecipeCompanion({ adapter, scope }: { adapter: RuntimeAdapter; scope: Scope }) {
  return (
    <CompanionProvider key={scopeKey(scope)} adapter={adapter} scope={scope}>
      <FloatingCompanion />
    </CompanionProvider>
  )
}
