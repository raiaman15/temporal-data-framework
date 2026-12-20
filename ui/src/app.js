// Hash router: #/Jobs shows the Jobs screen. #/ or no hash shows the Overview.
const SCREENS = { Main, Runs, RunDetail, Alerts, Jobs, Assets, AssetDetail, Checks, Governance, Workers, Utilities, CredentialRotation, Activity, Settings };
const TEMPLATES = { page: compile(window.TDF_TEMPLATES.page), rundetail: compile(window.TDF_TEMPLATES.rundetail) };
const SUB = { sidenav: compile(window.TDF_TEMPLATES.sidenav), topbar: compile(window.TDF_TEMPLATES.topbar) };

function sub(tpl, Cls) {
  return (props) => {
    const comp = new Cls(props);
    const out = [];
    tpl.childNodes.forEach((c) => build(c, comp.renderVals(), out, {}));
    return out;
  };
}
class TopBar extends DCLogic { renderVals() { return {}; } }
const view = new View(document.getElementById('app'), TEMPLATES, { SideNav: sub(SUB.sidenav, SideNav), TopBar: sub(SUB.topbar, TopBar) });

function route() {
  const name = (location.hash.replace(/^#\/?/, '') || 'Main').split('?')[0];
  const Cls = SCREENS[name] || Main;
  document.title = (Cls === Main ? 'Overview' : name.replace(/([a-z])([A-Z])/g, '$1 $2')) + ' · Temporal data framework';
  view.show(new Cls({ layout: 'auto' }), Cls === RunDetail ? 'rundetail' : 'page');
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
window.TDF = { SCREENS, route, view };
route();
