'use client'

import type { RuntimeAdapter, Scope } from '../../packages/core/src/index'
import { scopeKey } from '../../packages/core/src/index'
import { CompanionProvider, FloatingCompanion } from '../../packages/react/src/index'

/** Keep the runtime in the owner of the thread, outside each surface. */
export function RecipeCompanion({ adapter, scope }: { adapter: RuntimeAdapter; scope: Scope }) {
  return (
    <CompanionProvider key={scopeKey(scope)} adapter={adapter} scope={scope}>
      <FloatingCompanion />
    </CompanionProvider>
  )
}
