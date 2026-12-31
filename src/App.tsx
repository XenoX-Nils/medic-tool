import { HashRouter } from 'react-router'
import type { KeyValueStore } from './engine/storage'
import { SettingsProvider } from './app/settings'
import { AppRoutes } from './app/routes'
import { DesktopProvider } from './desktop/context'
import { DesktopBridge } from './desktop/DesktopBridge'

export default function App({ store }: { store: KeyValueStore }) {
  return (
    <DesktopProvider>
      <SettingsProvider store={store}>
        <DesktopBridge />
        <HashRouter><AppRoutes /></HashRouter>
      </SettingsProvider>
    </DesktopProvider>
  )
}
