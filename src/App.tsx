import { HashRouter } from 'react-router'
import type { KeyValueStore } from './engine/storage'
import { SettingsProvider } from './app/settings'
import { AppRoutes } from './app/routes'
import { DesktopProvider } from './desktop/context'
import { DesktopBridge } from './desktop/DesktopBridge'
import { UpdateHint } from './desktop/UpdateHint'

export default function App({ store }: { store: KeyValueStore }) {
  return (
    <DesktopProvider>
      <SettingsProvider store={store}>
        <DesktopBridge />
        <UpdateHint />
        <HashRouter><AppRoutes /></HashRouter>
      </SettingsProvider>
    </DesktopProvider>
  )
}
