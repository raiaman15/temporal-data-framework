class SideNav extends DCLogic {
  renderVals() {
    const a = this.props.active ?? 'overview';
    const keys = ["overview", "runs", "alerts", "jobs", "assets", "checks", "governance", "workers", "internal", "activity", "settings"];
    const n = {};
    for (const k of keys) {
      const on = k === a;
      n[k] = { c: on ? '#FFFFFF' : 'rgba(255, 255, 255, 0.76)', bg: on ? 'rgba(255, 255, 255, 0.12)' : 'transparent', dot: on ? 'var(--color-primary, #1F63E8)' : 'transparent', cur: on ? 'page' : 'false' };
    }
    return { n };
  }
}
