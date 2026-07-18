import { App as F7App, Views, View, Toolbar, Link } from 'framework7-react'
import routes from './routes.js'
import PinGate from './components/PinGate.jsx'
import InstallHint from './components/InstallHint.jsx'
import AppIcon from './components/AppIcon.jsx'

const f7params = {
  name: 'Parking Manager',
  theme: 'ios', // iOS look on every platform
  darkMode: true, // dark fintech theme
  routes,
  view: {
    iosDynamicNavbar: true,
    browserHistory: false, // in-app routing only (URL stays at "/")
  },
  dialog: { buttonOk: 'OK', buttonCancel: 'Cancel' },
}

export default function App() {
  return (
    <F7App {...f7params}>
      <PinGate>
        <Views tabs className="safe-areas">
          <Toolbar tabbar icons bottom className="fintab">
            <Link tabLink="#view-home" tabLinkActive>
              <AppIcon name="home" size={23} />
              <span className="tabbar-label">Home</span>
            </Link>
            <Link tabLink="#view-records">
              <AppIcon name="records" size={23} />
              <span className="tabbar-label">Records</span>
            </Link>
            <Link tabLink="#view-add" className="tab-fab">
              <span className="fab-disc">
                <AppIcon name="add" size={28} strokeWidth={2.4} />
              </span>
            </Link>
            <Link tabLink="#view-pricing">
              <AppIcon name="pricing" size={23} />
              <span className="tabbar-label">Pricing</span>
            </Link>
            <Link tabLink="#view-settings">
              <AppIcon name="profile" size={23} />
              <span className="tabbar-label">Profile</span>
            </Link>
          </Toolbar>

          <View id="view-home" main tab tabActive url="/" iosDynamicNavbar={false} />
          <View id="view-records" tab url="/records/" />
          <View id="view-add" tab url="/add/" />
          <View id="view-pricing" tab url="/pricing/" />
          <View id="view-settings" tab url="/settings/" />
        </Views>

        <InstallHint />
      </PinGate>
    </F7App>
  )
}
