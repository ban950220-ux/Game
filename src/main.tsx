import '@fontsource/jua/400.css'
import { render } from 'preact'
import { workOffline } from './app/offline'
import { App } from './ui/App'
import './ui/styles.css'

render(<App />, document.getElementById('app')!)
workOffline()
