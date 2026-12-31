import { HashRouter } from 'react-router'
import type { KeyValueStore } from './engine/storage'
import { SettingsProvider } from './app/settings'
import { AppRoutes } from './app/routes'

export default function App({ store }: { store: KeyValueStore }) {
  return (
    <SettingsProvider store={store}>
      <HashRouter><AppRoutes /></HashRouter>
    </SettingsProvider>
  )
}
