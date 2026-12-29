import * as XLSX from 'xlsx';
import {
  DEFAULT_LINES,
  DEFAULT_MF_POLICIES,
  DEFAULT_MONTHS,
  computeManpowerPlan,
  normMF,
  parseEmployeeMasterWorkbook,
  parseLinePolicyWorkbook,
  parseRoutingMasterWorkbook,
  parseUnifiedDemandWorkbook,
  type EmployeeMasterRow,
  type LinePolicy,
  type MFPolicy,
  type ManpowerCalcResult,
  type MonthConfig,
  type PartRouting,
  type UnifiedDemandData,
} from './utils/manpowerEngine';
import {
  downloadFinalReportPNG,
  downloadFinalReportStyledExcel,
  downloadFullManpowerXLSX,
} from './utils/manpowerReportExport';

export interface V43ModulesDeps {
  getData: () => any;
  setData: (d: any) => void;
  getState: () => any;
  getCalMap: () => Record<string, any>;
  getPeriodYm: () => string;
  apiFetch: (url: string, opts?: RequestInit) => Promise<Response>;
  escHtml: (str: any) => string;
  fmtQty: (n: any) => string;
  fmtVal: (n: any) => string;
  fmtDRDateDMY: (iso: string) => string;
  scaleUnitLabel: () => string;
  drNormMFName: (mf: any) => string;
  drMFPillClass: (mf: string) => string;
  matchesMFAndLine: (mfVal: any, lineVal: any) => boolean;
  norm4MDateISO: (rawVal: any) => string;
  xmlEsc: (s: any) => string;
  dataUrlToUint8Array: (dataUrl: string) => Uint8Array;
  buildStoredZipBlob: (entries: Array<{ name: string; data: string | Uint8Array }>) => Blob;
  canWriteInvEsc: () => boolean;
  canSaveMpReq: () => boolean;
  canUploadMPCalc?: () => boolean;
  reloadData?: () => Promise<void>;
}

export function createV43ModulesController(deps: V43ModulesDeps) {
  const {
    getData,
    setData,
    getState,
    getCalMap,
    getPeriodYm,
    apiFetch,
    escHtml,
    fmtQty,
    fmtVal,
    fmtDRDateDMY,
    scaleUnitLabel,
    drNormMFName,
    drMFPillClass,
    matchesMFAndLine,
    norm4MDateISO,
    xmlEsc,
    dataUrlToUint8Array,
    buildStoredZipBlob,
    canWriteInvEsc,
    canSaveMpReq,
    canUploadMPCalc,
    reloadData,
  } = deps;

  let INV_ESC_LIST: any[] = [];
  const LOCAL_OVERRIDE: {
    demand?: UnifiedDemandData;
    employees?: EmployeeMasterRow[];
    routings?: PartRouting[];
    lines?: LinePolicy[];
    mfPolicies?: MFPolicy[];
    fileNames: { demand?: string; emp?: string; routing?: string; policy?: string };
  } = { fileNames: {} };

  function syncFromData() {
    const DATA = getData();
    INV_ESC_LIST = Array.isArray(DATA?.inventory?.escalations) ? [...DATA.inventory.escalations] : [];
  }

  function showV43Toast(msg: string, isError = false) {
    let el = document.getElementById('v43-toast-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'v43-toast-banner';
      el.className = 'v43-toast';
      (document.querySelector('.daily-md-root') || document.body).appendChild(el);
    }
    el.textContent = msg;
    el.className = `v43-toast show ${isError ? 'err' : 'ok'}`;
    window.clearTimeout((el as any).__tid);
    (el as any).__tid = window.setTimeout(() => {
      el?.classList.remove('show');
    }, 3600);
  }

  function populateDropdowns() {
    const DATA = getData();
    if (DATA?.inventory?.available) {
      const selPl = document.getElementById('sel-inv-planner') as HTMLSelectElement | null;
      const selSp = document.getElementById('sel-inv-supplier') as HTMLSelectElement | null;
      const planners = Array.from(new Set((DATA.inventory.rm_parts || []).map((x: any) => x.planner).filter(Boolean))).sort() as string[];
      const suppliers = Array.from(new Set((DATA.inventory.rm_parts || []).map((x: any) => x.supplier).filter(Boolean))).sort() as string[];
      if (selPl) {
        const cur = selPl.value || 'ALL';
        selPl.innerHTML = `<option value="ALL">All Planners</option>`;
        planners.forEach((p) => {
          const opt = document.createElement('option');
          opt.value = p;
          opt.textContent = p;
          selPl.appendChild(opt);
        });
        if (planners.includes(cur)) selPl.value = cur;
      }
      if (selSp) {
        const cur = selSp.value || 'ALL';
        selSp.innerHTML = `<option value="ALL">All Suppliers</option>`;
        suppliers.forEach((s) => {
          const opt = document.createElement('option');
          opt.value = s;
          opt.textContent = s;
          selSp.appendChild(opt);
        });
        if (suppliers.includes(cur)) selSp.value = cur;
      }
    }

    if (DATA?.mp_calc?.available) {
      const ms = DATA.mp_calc.months || [];
      [0, 1, 2].forEach((i) => {
        if (ms[i]) {
          const lEl = document.getElementById('lbl-mpc-wd' + i);
          const iEl = document.getElementById('inp-mpc-wd' + i) as HTMLInputElement | null;
          if (lEl) lEl.textContent = ms[i].label || 'M' + i;
          if (iEl) iEl.value = String(ms[i].wd || 25);
        }
      });
    }
  }

  // ==========================================================================
  // TAB 11: PROACTIVE INVENTORY & SHORTAGE CONTROL TOWER
  // ==========================================================================
  function setInvSubView(view: string) {
    const STATE = getState();
    STATE.invSubView = view || 'TOWER';
    ['TOWER', 'ACCOUNTABILITY', 'ESCALATIONS'].forEach((k) => {
      const idMap: Record<string, string> = {
        TOWER: 'btn-inv-sub-tower',
        ACCOUNTABILITY: 'btn-inv-sub-acc',
        ESCALATIONS: 'btn-inv-sub-esc',
      };
      document.getElementById(idMap[k])?.classList.toggle('active', STATE.invSubView === k);
    });
    const secTower = document.getElementById('sec-inv-tower');
    const secAcc = document.getElementById('sec-inv-acc');
    const secEsc = document.getElementById('sec-inv-esc');
    if (secTower) secTower.style.display = STATE.invSubView === 'TOWER' ? 'block' : 'none';
    if (secAcc) secAcc.style.display = STATE.invSubView === 'ACCOUNTABILITY' ? 'block' : 'none';
    if (secEsc) secEsc.style.display = STATE.invSubView === 'ESCALATIONS' ? 'block' : 'none';
    renderInventoryTowerTab();
  }

  function setInvRiskFilter(rf: string) {
    const STATE = getState();
    STATE.invRiskFilter = rf || 'SHORT';
    ['SHORT', 'P1', 'P2', 'P3', 'P4', 'ALL'].forEach((k) => {
      const b = document.getElementById('btn-inv-rf-' + k);
      if (!b) return;
      b.className = 'inv-flt-btn';
      if (STATE.invRiskFilter === k) {
        b.classList.add(k === 'P1' ? 'active-p1' : k === 'P2' ? 'active-p2' : 'active');
      }
    });
    renderInventoryTowerTab();
  }

  function toggleInvIncludeQI(checked: boolean) {
    getState().invIncludeQI = Boolean(checked);
    renderInventoryTowerTab();
  }

  function toggleInvRow(partKey: string) {
    const STATE = getState();
    if (!Array.isArray(STATE.invExpanded)) STATE.invExpanded = [];
    const idx = STATE.invExpanded.indexOf(partKey);
    if (idx >= 0) STATE.invExpanded.splice(idx, 1);
    else STATE.invExpanded.push(partKey);
    renderInventoryTowerTab();
  }

  function filterInvBySupplier(supName: string) {
    const sel = document.getElementById('sel-inv-supplier') as HTMLSelectElement | null;
    if (sel) sel.value = supName;
    setInvSubView('TOWER');
    setInvRiskFilter('ALL');
  }

  function filterInvByPlanner(plName: string) {
    const sel = document.getElementById('sel-inv-planner') as HTMLSelectElement | null;
    if (sel) sel.value = plName;
    setInvSubView('TOWER');
    setInvRiskFilter('SHORT');
  }

  function resetInvLocalFilters() {
    ['sel-inv-origin', 'sel-inv-planner', 'sel-inv-supplier', 'sel-inv-abc'].forEach((id) => {
      const el = document.getElementById(id) as HTMLSelectElement | null;
      if (el) el.value = 'ALL';
    });
    const sInp = document.getElementById('inp-inv-search') as HTMLInputElement | null;
    if (sInp) sInp.value = '';
    getState().invExpanded = [];
    setInvRiskFilter('SHORT');
  }

  function toggleInvPresentMode() {
    const pnl = document.getElementById('pnl-inv-tower');
    const btn = document.getElementById('btn-inv-present');
    if (!pnl) return;
    const isNow = !pnl.classList.contains('dr-present-mode');
    pnl.classList.toggle('dr-present-mode', isNow);
    pnl.classList.remove('collapsed');
    if (btn) {
      btn.textContent = isNow ? '✕ Exit Present' : '🖥️ Present View';
      btn.classList.toggle('btn-present-active', isNow);
    }
  }

  function exitInvPresentMode() {
    const pnl = document.getElementById('pnl-inv-tower');
    const btn = document.getElementById('btn-inv-present');
    if (pnl && pnl.classList.contains('dr-present-mode')) {
      pnl.classList.remove('dr-present-mode');
      if (btn) {
        btn.textContent = '🖥️ Present View';
        btn.classList.remove('btn-present-active');
      }
    }
  }

  function buildInventoryTowerData() {
    const DATA = getData();
    const STATE = getState();
    const CAL_MAP = getCalMap();
    const inv = DATA?.inventory;
    if (!inv || !inv.available) return null;

    const selDate = STATE.selectedDate || DATA.meta?.default_ref_date || '';
    const totWorkDays = Math.max(1, Number(DATA.meta?.total_working_days || 25));
    const calRec = CAL_MAP[selDate];
    const elapsedWD = calRec ? Math.max(1, Number(calRec.cum_work_days || 1)) : Math.max(1, Math.min(totWorkDays, 18));
    const balWD = Math.max(1, totWorkDays - elapsedWD);
    const nextMonthWD = 25;

    const fgState: Record<string, any> = {};
    (inv.fg_catalog || []).forEach((f: any) => {
      const dailyArr = (inv.fg_daily_act && inv.fg_daily_act[f.fg]) || [];
      let actTD = 0;
      if (dailyArr.length > 0) {
        dailyArr.forEach((pair: [string, number]) => {
          if (!selDate || pair[0] <= selDate) actTD += Number(pair[1] || 0);
        });
      } else {
        actTD = Number(f.base_act || 0);
      }
      const m0Plan = Number(f.m0_plan || 0);
      const balToProd = Math.max(0, m0Plan - actTD);
      fgState[f.fg] = {
        ...f,
        act_td: actTD,
        bal_prod: balToProd,
        bal_rev: balToProd * Number(f.price || 0),
      };
    });

    const bomByRM: Record<string, any[]> = {};
    (inv.bom_links || []).forEach((lk: any) => {
      if (!bomByRM[lk.rm]) bomByRM[lk.rm] = [];
      bomByRM[lk.rm].push(lk);
    });

    const escByRM: Record<string, any[]> = {};
    (INV_ESC_LIST || []).forEach((e: any) => {
      const p = String(e.RM_Part || '').trim();
      if (!p) return;
      if (!escByRM[p]) escByRM[p] = [];
      escByRM[p].push(e);
    });

    const fOrigin = (document.getElementById('sel-inv-origin') as HTMLSelectElement | null)?.value || 'ALL';
    const fPlanner = (document.getElementById('sel-inv-planner') as HTMLSelectElement | null)?.value || 'ALL';
    const fSupplier = (document.getElementById('sel-inv-supplier') as HTMLSelectElement | null)?.value || 'ALL';
    const fABC = (document.getElementById('sel-inv-abc') as HTMLSelectElement | null)?.value || 'ALL';
    const qSearch = ((document.getElementById('inp-inv-search') as HTMLInputElement | null)?.value || '').trim().toLowerCase();

    const allEvaluated: any[] = [];
    const blockedFGSet = new Set<string>();
    let blockedFGRevTotal = 0;

    (inv.rm_parts || []).forEach((rm: any) => {
      if (!matchesMFAndLine(rm.mf, rm.line)) return;
      if (fOrigin !== 'ALL' && rm.loc_imp !== fOrigin) return;
      if (fPlanner !== 'ALL' && rm.planner !== fPlanner) return;
      if (fSupplier !== 'ALL' && rm.supplier !== fSupplier) return;
      if (fABC !== 'ALL' && rm.abc !== fABC) return;

      const links = bomByRM[rm.part] || [];
      let balReq = 0, m0Req = 0, m1Req = 0, m2Req = 0, maxBomQty = 0;
      const whereUsed: any[] = [];
      links.forEach((lk: any) => {
        const fg = fgState[lk.fg];
        if (!fg) return;
        const qpa = Number(lk.qty || 0);
        if (qpa > maxBomQty) maxBomQty = qpa;
        const rBal = fg.bal_prod * qpa;
        const rM0 = fg.m0_plan * qpa;
        const rM1 = fg.m1_plan * qpa;
        const rM2 = fg.m2_plan * qpa;
        balReq += rBal;
        m0Req += rM0;
        m1Req += rM1;
        m2Req += rM2;
        if (rBal > 0 || rM0 > 0 || rM1 > 0) {
          whereUsed.push({
            fg: fg.fg,
            customer: fg.customer,
            model: fg.model,
            qpa,
            m0_plan: fg.m0_plan,
            act_td: fg.act_td,
            bal_prod: fg.bal_prod,
            rm_bal_req: rBal,
            fg_price: fg.price,
            fg_bal_rev: fg.bal_rev,
          });
        }
      });
      whereUsed.sort((a, b) => b.rm_bal_req - a.rm_bal_req || b.fg_bal_rev - a.fg_bal_rev);

      const st = (inv.mb52_stock && inv.mb52_stock[rm.part]) || { wh: 0, line: 0, qi: 0, hold: 0, transit: 0 };
      const altSt = (rm.alt_pn && inv.mb52_stock && inv.mb52_stock[rm.alt_pn]) || { wh: 0, line: 0, qi: 0, hold: 0, transit: 0 };
      const altUsable = Number(altSt.wh || 0) + Number(altSt.line || 0) + (STATE.invIncludeQI ? Number(altSt.qi || 0) : 0);

      const whStk = Number(st.wh || 0);
      const lineStk = Number(st.line || 0);
      const qiStk = Number(st.qi || 0);
      const holdStk = Number(st.hold || 0);
      const floorStk = whStk + lineStk;
      const usableStk = STATE.invIncludeQI ? floorStk + qiStk : floorStk;

      const recArr = (inv.rm_daily_rec && inv.rm_daily_rec[rm.part]) || [];
      let recTD = 0;
      recArr.forEach((pair: [string, number]) => {
        if (!selDate || pair[0] <= selDate) recTD += Number(pair[1] || 0);
      });
      const inwardRate = recTD / elapsedWD;

      const gitObj = (inv.git_map && inv.git_map[rm.part]) || { qty: 0, eta: '', pos: [] };
      const gitQty = Number(gitObj.qty || 0) + Number(st.transit || 0);

      const burnPerDay = balReq > 0 ? balReq / balWD : 0;
      const doh = burnPerDay > 0 ? usableStk / burnPerDay : null;
      const floorDoh = burnPerDay > 0 ? floorStk / burnPerDay : null;
      const shortage = usableStk - balReq;
      const shortageVal = shortage < 0 ? Math.abs(shortage) * Number(rm.price || 0) : 0;
      const netAfterGit = usableStk + gitQty - balReq;

      const m1Cov = shortage - m1Req;
      const m1Doh = m1Req > 0 ? shortage / (m1Req / nextMonthWD) : null;

      const capPerDay = rm.monthly_cap > 0 ? rm.monthly_cap / totWorkDays : 0;
      const capAlert = rm.monthly_cap > 0 && (m0Req > rm.monthly_cap || m1Req > rm.monthly_cap || (burnPerDay > 0 && burnPerDay > capPerDay));

      const isQIUnlock = balReq > 0 && (floorStk < balReq || (floorDoh !== null && floorDoh < 3)) && (qiStk > 0 || holdStk > 0);

      let fgRevAtRisk = 0;
      if (shortage < 0 && balReq > 0) {
        const shortRatio = Math.min(1, Math.abs(shortage) / balReq);
        whereUsed.forEach((wu) => {
          if (wu.rm_bal_req > 0) fgRevAtRisk += wu.fg_bal_rev * shortRatio;
        });
      }

      let tier = 'OK';
      let tierLabel = 'Safe';
      let tierRank = 5;
      if (balReq > 0 && (usableStk <= 0 || (doh !== null && doh < 3.0))) {
        tier = 'P1';
        tierLabel = usableStk <= 0 ? 'P1 Zero Stk' : 'P1 Critical';
        tierRank = 1;
      } else if (isQIUnlock) {
        tier = 'P2';
        tierLabel = 'P2 QI/Hold';
        tierRank = 2;
      } else if (balReq > 0 && (shortage < 0 || (doh !== null && doh <= 6.0))) {
        tier = 'P3';
        tierLabel = 'P3 Monitor';
        tierRank = 3;
      } else if ((m1Req > 0 && m1Cov < 0) || capAlert) {
        tier = 'P4';
        tierLabel = capAlert ? 'P4 Cap Risk' : 'P4 M+1 Risk';
        tierRank = 4;
      }

      if (tier === 'P1' || (shortage < 0 && balReq > 0)) {
        whereUsed.forEach((wu) => {
          if (wu.rm_bal_req > 0 && !blockedFGSet.has(wu.fg)) {
            blockedFGSet.add(wu.fg);
            blockedFGRevTotal += wu.fg_bal_rev;
          }
        });
      }

      const escs = escByRM[rm.part] || [];
      const activeEsc = escs.find((e) => String(e.Status || 'Open').toLowerCase() !== 'resolved') || escs[0] || null;

      if (qSearch) {
        const fgHay = whereUsed.map((w) => `${w.fg} ${w.customer} ${w.model}`).join(' ');
        const escHay = escs.map((e) => `${e.Reason_Category} ${e.Action_Plan} ${e.Support_Needed}`).join(' ');
        const hay = `${rm.part} ${rm.desc} ${rm.supplier} ${rm.mf} ${rm.line} ${rm.planner} ${rm.last_rem} ${fgHay} ${escHay}`.toLowerCase();
        if (!hay.includes(qSearch)) return;
      }

      allEvaluated.push({
        ...rm,
        bal_req: balReq, m0_req: m0Req, m1_req: m1Req, m2_req: m2Req, max_bom_qty: maxBomQty,
        burn_day: burnPerDay, wh_stk: whStk, line_stk: lineStk, qi_stk: qiStk, hold_stk: holdStk,
        floor_stk: floorStk, usable_stk: usableStk, alt_usable: altUsable,
        shortage, shortage_val: shortageVal, doh, git_qty: gitQty, git_eta: gitObj.eta || '',
        net_after_git: netAfterGit, rec_td: recTD, inward_rate: inwardRate,
        m1_cov: m1Cov, m1_doh: m1Doh, cap_day: capPerDay, cap_alert: capAlert,
        is_qi_unlock: isQIUnlock, fg_rev_risk: fgRevAtRisk,
        tier, tier_label: tierLabel, tier_rank: tierRank,
        where_used: whereUsed, escs, active_esc: activeEsc,
      });
    });

    allEvaluated.sort((a, b) =>
      a.tier_rank - b.tier_rank || b.shortage_val - a.shortage_val || a.shortage - b.shortage || b.bal_req - a.bal_req
    );

    const kpi = {
      shortCnt: 0, shortVal: 0, zeroCnt: 0, zeroVal: 0,
      doh3Cnt: 0, monCnt: 0, safeCnt: 0, qiUnlockCnt: 0, qiUnlockQty: 0,
      blockedFGCnt: blockedFGSet.size, blockedFGRev: blockedFGRevTotal,
      m1RiskCnt: 0, capAlertCnt: 0, openEscCnt: 0,
      balWD, elapsedWD, totWorkDays,
    };
    allEvaluated.forEach((r) => {
      if (r.bal_req > 0 && r.shortage < 0) { kpi.shortCnt++; kpi.shortVal += r.shortage_val; }
      if (r.bal_req > 0 && r.usable_stk <= 0) { kpi.zeroCnt++; kpi.zeroVal += r.shortage_val; }
      if (r.bal_req > 0 && r.doh !== null) {
        if (r.doh < 3) kpi.doh3Cnt++;
        else if (r.doh <= 6) kpi.monCnt++;
        else kpi.safeCnt++;
      }
      if (r.is_qi_unlock) { kpi.qiUnlockCnt++; kpi.qiUnlockQty += r.qi_stk + r.hold_stk; }
      if (r.m1_req > 0 && r.m1_cov < 0) kpi.m1RiskCnt++;
      if (r.cap_alert) kpi.capAlertCnt++;
      if (r.active_esc && String(r.active_esc.Status || 'Open').toLowerCase() !== 'resolved') kpi.openEscCnt++;
    });

    const rf = STATE.invRiskFilter || 'SHORT';
    const displayed = allEvaluated.filter((r) => {
      if (rf === 'P1') return r.tier === 'P1';
      if (rf === 'P2') return r.is_qi_unlock;
      if (rf === 'P3') return r.tier === 'P3';
      if (rf === 'P4') return (r.m1_req > 0 && r.m1_cov < 0) || r.cap_alert;
      if (rf === 'SHORT') return r.tier === 'P1' || r.tier === 'P2' || r.tier === 'P3' || (r.bal_req > 0 && r.shortage < 0);
      return r.bal_req > 0 || r.m0_req > 0 || r.m1_req > 0 || r.usable_stk > 0;
    });

    return { selDate, dmy: fmtDRDateDMY(selDate), kpi, allEvaluated, displayed, meta: inv };
  }

  function renderInventoryTowerTab() {
    const tb = document.getElementById('tb-inv-tower');
    const tf = document.getElementById('tf-inv-tower');
    if (!tb || !tf) return;

    const DATA = getData();
    const STATE = getState();
    const writable = canWriteInvEsc();
    const res = buildInventoryTowerData();
    if (!res) {
      const miss = (DATA?.inventory?.missing_files || ['RM_Part_Master.xlsx', 'BOM_Master.xlsx']).join(', ');
      tb.innerHTML = `<tr><td colspan="20" class="center" style="padding:24px;color:var(--text-muted);font-weight:700;">
        Upload <strong>${escHtml(miss)}</strong> in <strong>Data Entry &amp; Uploads</strong> (U19 &amp; U20) to activate the Proactive Inventory &amp; Shortage Control Tower.
        ${DATA?.inventory?.error ? `<div style="margin-top:6px;color:var(--red);font-size:10.5px;">${escHtml(DATA.inventory.error)}</div>` : ''}
      </td></tr>`;
      tf.innerHTML = '';
      const subEscCntEl = document.getElementById('inv-sub-esc-cnt');
      if (subEscCntEl) subEscCntEl.textContent = String((INV_ESC_LIST || []).filter((e) => String(e.Status || 'Open').toLowerCase() !== 'resolved').length);
      return;
    }

    const { dmy, kpi, allEvaluated, displayed, meta } = res;
    const setTxt = (id: string, txt: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    setTxt('inv-hdr-title', `Proactive Inventory & Shortage Control Tower — ${dmy} (Bal WD: ${kpi.balWD} | Elapsed: ${kpi.elapsedWD}/${kpi.totWorkDays})`);
    const slocTag = meta.mb52_meta?.has_sloc ? 'Multi-SLoc Active' : 'Total Unrestricted (Add SLoc col in MB52 for 002/100/917 split)';
    setTxt('inv-data-source-meta', `Masters: ${meta.rm_master_file} + ${meta.bom_master_file} • MB52: ${slocTag} • GIT: ${meta.has_git ? meta.git_file : 'Optional (Open_PO_GIT.xlsx)'}`);

    setTxt('inv-kpi-sh-cnt', `${kpi.shortCnt} Parts`);
    setTxt('inv-kpi-sh-val', fmtVal(kpi.shortVal));
    setTxt('inv-kpi-wd-lbl', `Bal WD: ${kpi.balWD}d`);
    setTxt('inv-kpi-z-cnt', `${kpi.zeroCnt} Parts`);
    setTxt('inv-kpi-z-val', fmtVal(kpi.zeroVal));
    setTxt('inv-kpi-doh3-cnt', `${kpi.doh3Cnt} Parts`);
    setTxt('inv-kpi-mon-pill', `${kpi.monCnt} Monitor (3–6d)`);
    setTxt('inv-kpi-safe-cnt', `Safe (>6d): ${kpi.safeCnt}`);
    setTxt('inv-kpi-qi-cnt', `${kpi.qiUnlockCnt} Parts`);
    setTxt('inv-kpi-qi-qty', `${fmtQty(kpi.qiUnlockQty)} Nos`);
    setTxt('inv-kpi-fg-cnt', `${kpi.blockedFGCnt} FGs`);
    setTxt('inv-kpi-fg-rev', fmtVal(kpi.blockedFGRev));
    setTxt('inv-kpi-unit-lbl', scaleUnitLabel());
    setTxt('inv-kpi-m1-cnt', `${kpi.m1RiskCnt} Parts`);
    setTxt('inv-kpi-cap-pill', `${kpi.capAlertCnt} Cap Alert`);
    setTxt('inv-kpi-esc-cnt', `Escalated: ${kpi.openEscCnt}`);
    setTxt('inv-sub-esc-cnt', String(kpi.openEscCnt));

    const expanded = Array.isArray(STATE.invExpanded) ? STATE.invExpanded : [];
    let tBalReq = 0, tUsable = 0, tShortQty = 0, tShortVal = 0, tGit = 0, tFgRev = 0;
    const rowsHtml: string[] = [];

    if (!displayed.length) {
      rowsHtml.push(`<tr><td colspan="20" class="center" style="padding:20px;color:var(--green);font-weight:700;">✓ No parts match the selected risk filter (${escHtml(STATE.invRiskFilter || 'SHORT')}).</td></tr>`);
    } else {
      displayed.forEach((r) => {
        tBalReq += r.bal_req;
        tUsable += r.usable_stk;
        if (r.shortage < 0) { tShortQty += r.shortage; tShortVal += r.shortage_val; }
        tGit += r.git_qty;
        tFgRev += r.fg_rev_risk;

        const isOpen = expanded.includes(r.part);
        const icon = isOpen ? '▾' : '▸';
        const dohStr = r.doh === null ? 'NR' : r.doh.toFixed(1) + 'd';
        const dohCol = r.doh === null ? 'var(--text-muted)' : r.doh < 3 ? 'var(--red)' : r.doh <= 6 ? 'var(--amber)' : 'var(--green)';
        const shCol = r.shortage < 0 ? 'var(--red)' : 'var(--green)';
        const m1Col = r.m1_cov < 0 ? 'var(--amber)' : 'var(--green)';
        const m1DohStr = r.m1_doh === null ? '--' : r.m1_doh.toFixed(1) + 'd';
        const safePartAttr = escHtml(r.part).replace(/'/g, '&#39;');
        const escBtn = !writable
          ? `<span class="pill blue" style="font-size:9px;">${r.active_esc ? escHtml(r.active_esc.Status || 'Open') : 'Read Only'}</span>`
          : r.active_esc
            ? `<button class="btn-edit" onclick="event.stopPropagation();openEditInvEscModal('${escHtml(r.active_esc.Esc_ID).replace(/'/g, '&#39;')}')">Edit Esc</button>`
            : `<button class="btn-esc-soft" onclick="event.stopPropagation();openNewInvEscModal('${safePartAttr}')">+ Escalate</button>`;

        rowsHtml.push(`
          <tr class="inv-rm-row ${isOpen ? 'dr-expanded-row' : ''}" onclick="toggleInvRow('${safePartAttr}')">
            <td><span class="inv-tier-pill inv-${r.tier}">${escHtml(r.tier_label)}</span></td>
            <td style="font-weight:800;color:var(--blue);white-space:nowrap"><span class="dr-toggle-icon">${icon}</span>${escHtml(r.part)}</td>
            <td style="max-width:190px;white-space:normal;">${escHtml(r.desc)}${r.alt_pn ? `<div style="font-size:9px;color:var(--cyan);font-weight:700;">Alt: ${escHtml(r.alt_pn)} (${fmtQty(r.alt_usable)})</div>` : ''}</td>
            <td style="max-width:165px;white-space:normal;"><div style="font-weight:700">${escHtml(r.supplier)}</div><div style="font-size:9px;color:var(--text-muted)">${escHtml(r.loc_imp)} • ${escHtml(r.mode)}${r.abc ? ' • ' + escHtml(r.abc) : ''}</div></td>
            <td><span class="dr-mf-pill ${drMFPillClass(drNormMFName(r.mf))}" style="font-size:9.5px;padding:1px 5px;">${escHtml(drNormMFName(r.mf))}</span></td>
            <td style="font-weight:700">${escHtml(r.planner || '--')}</td>
            <td class="num" style="color:var(--blue);font-weight:800">${fmtQty(r.bal_req)}</td>
            <td class="num">${r.burn_day > 0 ? r.burn_day.toFixed(0) : '0'}</td>
            <td class="num">${fmtQty(r.wh_stk)}</td>
            <td class="num">${fmtQty(r.line_stk)}</td>
            <td class="num" style="color:${r.qi_stk > 0 ? 'var(--purple)' : 'var(--text-muted)'};font-weight:${r.qi_stk > 0 ? '800' : '600'}">${fmtQty(r.qi_stk)}</td>
            <td class="num" style="color:${r.hold_stk > 0 ? 'var(--amber)' : 'var(--text-muted)'}">${fmtQty(r.hold_stk)}</td>
            <td class="num" style="font-weight:800">${fmtQty(r.usable_stk)}</td>
            <td class="num" style="color:${shCol};font-weight:900">${r.shortage >= 0 ? '+' : ''}${fmtQty(r.shortage)}${r.shortage_val > 0 ? `<div style="font-size:9px;font-weight:700">${fmtVal(r.shortage_val)}</div>` : ''}</td>
            <td class="num" style="color:${dohCol};font-weight:900">${dohStr}</td>
            <td class="num">${r.git_qty > 0 ? `<strong style="color:var(--cyan)">${fmtQty(r.git_qty)}</strong>${r.git_eta ? `<div style="font-size:9px;color:var(--text-muted)">${escHtml(fmtDRDateDMY(r.git_eta))}</div>` : ''}` : '--'}</td>
            <td class="num">${fmtQty(r.rec_td)}<div style="font-size:9px;color:${r.inward_rate < r.burn_day && r.burn_day > 0 ? 'var(--red)' : 'var(--text-muted)'}">${r.inward_rate.toFixed(0)}/d</div></td>
            <td class="num" style="color:${m1Col};font-weight:700">${r.m1_req > 0 ? `${r.m1_cov >= 0 ? '+' : ''}${fmtQty(r.m1_cov)}<div style="font-size:9px">${m1DohStr}</div>` : '--'}</td>
            <td class="num" style="color:${r.fg_rev_risk > 0 ? 'var(--blue)' : 'var(--text-muted)'};font-weight:800">${r.fg_rev_risk > 0 ? fmtVal(r.fg_rev_risk) : '--'}</td>
            <td class="center" style="white-space:nowrap">${escBtn}</td>
          </tr>
        `);

        if (isOpen) {
          const wuRows = !r.where_used.length
            ? `<tr><td colspan="9" class="center" style="padding:8px;color:var(--text-muted)">No active FG demand mapped in BOM_Master for ${escHtml(r.part)}.</td></tr>`
            : r.where_used.map((wu: any) => `
                <tr>
                  <td style="font-weight:800;color:var(--blue)">${escHtml(wu.fg)}</td>
                  <td>${escHtml(wu.customer || '--')}</td>
                  <td>${escHtml(wu.model || '--')}</td>
                  <td class="num" style="font-weight:800">${wu.qpa}</td>
                  <td class="num">${fmtQty(wu.m0_plan)}</td>
                  <td class="num" style="color:var(--green);font-weight:700">${fmtQty(wu.act_td)}</td>
                  <td class="num" style="color:var(--blue);font-weight:800">${fmtQty(wu.bal_prod)}</td>
                  <td class="num" style="font-weight:900;color:var(--red)">${fmtQty(wu.rm_bal_req)}</td>
                  <td class="num" style="font-weight:800;color:var(--blue)">${wu.fg_bal_rev > 0 ? fmtVal(wu.fg_bal_rev) : '--'}</td>
                </tr>
              `).join('');

          const escInfo = r.active_esc
            ? `<div style="padding:6px 10px;background:var(--bg-panel);border:1px solid var(--border);border-left:4px solid var(--blue);border-radius:5px;font-size:10.5px;">
                 <strong>Active Escalation (${escHtml(r.active_esc.Severity)} • ${escHtml(r.active_esc.Status)}):</strong>
                 [${escHtml(r.active_esc.Reason_Category)}] ${escHtml(r.active_esc.Action_Plan || '--')}
                 • <strong>ETA:</strong> ${escHtml(r.active_esc.ETA_Date ? fmtDRDateDMY(r.active_esc.ETA_Date) : '--')} (${escHtml(r.active_esc.Committed_Qty || '--')})
                 • <strong>Support:</strong> ${escHtml(r.active_esc.Support_Needed || '--')} • <strong>Owner:</strong> ${escHtml(r.active_esc.Action_Owner || r.planner)}
               </div>`
            : r.last_rem
              ? `<div style="padding:5px 10px;background:var(--bg-panel);border:1px solid var(--border);border-radius:5px;font-size:10px;color:var(--text-muted);"><strong>Baseline Remark (Master):</strong> ${escHtml(r.last_rem)}</div>`
              : '';

          const capBanner = r.cap_alert
            ? `<span class="inv-tier-pill inv-P4">⚠ Supplier Cap: ${fmtQty(r.monthly_cap)}/mo (${r.cap_day.toFixed(0)}/d) vs Req ${fmtQty(Math.max(r.m0_req, r.m1_req))}/mo</span>`
            : r.monthly_cap > 0
              ? `<span class="pill blue">Supplier Cap: ${fmtQty(r.monthly_cap)}/mo</span>`
              : '';

          rowsHtml.push(`
            <tr class="dr-drill-wrap">
              <td colspan="20">
                <div class="dr-drill-inner" style="border-left-color:#334e68;">
                  <div class="dr-drill-sec-hdr" style="color:var(--text-main);">
                    <span>🔎 Where-Used FG Impact — ${escHtml(r.part)} (${escHtml(r.desc)}) • ${r.where_used.length} Consuming FG Assemblies</span>
                    <div style="display:flex;gap:6px;align-items:center;">
                      ${capBanner}
                      ${r.alt_pn ? `<span class="pill green">Alternate P/N: ${escHtml(r.alt_pn)} (Stock: ${fmtQty(r.alt_usable)})</span>` : ''}
                      ${writable ? `<button class="btn-esc-primary" onclick="event.stopPropagation();openNewInvEscModal('${safePartAttr}')">+ Log / Update Escalation</button>` : ''}
                    </div>
                  </div>
                  ${escInfo}
                  <table class="data-grid">
                    <thead>
                      <tr>
                        <th>FG Part Number</th><th>Customer</th><th>Model / Assembly</th>
                        <th class="num">BOM Qty/Assy</th><th class="num">FG Month Plan</th><th class="num">FG Actual TD</th>
                        <th class="num">FG Bal to Produce</th><th class="num">RM Bal Req</th><th class="num">FG Balance Revenue</th>
                      </tr>
                    </thead>
                    <tbody>${wuRows}</tbody>
                  </table>
                </div>
              </td>
            </tr>
          `);
        }
      });
    }
    tb.innerHTML = rowsHtml.join('');

    tf.innerHTML = `
      <tr>
        <td colspan="6">DISPLAYED TOTAL (${displayed.length} of ${allEvaluated.length} Scoped Parts)</td>
        <td class="num">${fmtQty(tBalReq)}</td>
        <td></td><td></td><td></td><td></td><td></td>
        <td class="num">${fmtQty(tUsable)}</td>
        <td class="num" style="color:var(--red)">${fmtQty(tShortQty)} (${fmtVal(tShortVal)})</td>
        <td></td>
        <td class="num">${fmtQty(tGit)}</td>
        <td></td><td></td>
        <td class="num" style="color:var(--blue)">${fmtVal(tFgRev)}</td>
        <td></td>
      </tr>
    `;

    // Supplier & Planner Accountability Tables
    const supMap: Record<string, any> = {};
    const plMap: Record<string, any> = {};
    allEvaluated.forEach((r) => {
      const sKey = r.supplier || 'Unknown';
      if (!supMap[sKey]) supMap[sKey] = { supplier: sKey, loc_imp: r.loc_imp, active: 0, p1: 0, shortCnt: 0, shortVal: 0, fgRev: 0, capCnt: 0 };
      const sm = supMap[sKey];
      if (r.bal_req > 0 || r.m0_req > 0) sm.active++;
      if (r.tier === 'P1') sm.p1++;
      if (r.bal_req > 0 && r.shortage < 0) { sm.shortCnt++; sm.shortVal += r.shortage_val; }
      sm.fgRev += r.fg_rev_risk;
      if (r.cap_alert) sm.capCnt++;

      const pKey = r.planner || 'Unassigned';
      if (!plMap[pKey]) plMap[pKey] = { planner: pKey, total: 0, p1: 0, p2: 0, p3: 0, shortVal: 0, esc: 0 };
      const pm = plMap[pKey];
      if (r.bal_req > 0 || r.m0_req > 0) pm.total++;
      if (r.tier === 'P1') pm.p1++;
      if (r.is_qi_unlock) pm.p2++;
      if (r.tier === 'P3') pm.p3++;
      if (r.bal_req > 0 && r.shortage < 0) pm.shortVal += r.shortage_val;
      if (r.active_esc && String(r.active_esc.Status || 'Open').toLowerCase() !== 'resolved') pm.esc++;
    });

    const tbSup = document.getElementById('tb-inv-suppliers');
    if (tbSup) {
      const supList = Object.values(supMap)
        .filter((x: any) => x.shortCnt > 0 || x.p1 > 0 || x.capCnt > 0)
        .sort((a: any, b: any) => b.shortVal - a.shortVal || b.p1 - a.p1 || b.shortCnt - a.shortCnt);
      tbSup.innerHTML = !supList.length
        ? `<tr><td colspan="8" class="center" style="padding:14px;color:var(--green)">✓ No supplier shortages under current filter.</td></tr>`
        : supList.map((s: any) => `
            <tr style="cursor:pointer" onclick="filterInvBySupplier('${escHtml(s.supplier).replace(/'/g, '&#39;')}')">
              <td style="font-weight:800;color:var(--blue)">${escHtml(s.supplier)}</td>
              <td>${escHtml(s.loc_imp)}</td>
              <td class="num">${s.active}</td>
              <td class="num" style="color:${s.p1 > 0 ? 'var(--red)' : 'var(--text-muted)'};font-weight:900">${s.p1}</td>
              <td class="num" style="font-weight:800">${s.shortCnt}</td>
              <td class="num" style="color:var(--red);font-weight:800">${fmtVal(s.shortVal)}</td>
              <td class="num" style="color:var(--blue);font-weight:800">${fmtVal(s.fgRev)}</td>
              <td class="num">${s.capCnt > 0 ? `<span class="inv-tier-pill inv-P4">${s.capCnt}</span>` : '0'}</td>
            </tr>
          `).join('');
    }

    const tbPl = document.getElementById('tb-inv-planners');
    if (tbPl) {
      const plList = Object.values(plMap).sort((a: any, b: any) => b.p1 - a.p1 || b.shortVal - a.shortVal);
      tbPl.innerHTML = plList.map((p: any) => `
        <tr style="cursor:pointer" onclick="filterInvByPlanner('${escHtml(p.planner).replace(/'/g, '&#39;')}')">
          <td style="font-weight:800;color:var(--blue)">${escHtml(p.planner)}</td>
          <td class="num">${p.total}</td>
          <td class="num" style="color:${p.p1 > 0 ? 'var(--red)' : 'var(--text-muted)'};font-weight:900">${p.p1}</td>
          <td class="num" style="color:${p.p2 > 0 ? 'var(--purple)' : 'var(--text-muted)'};font-weight:800">${p.p2}</td>
          <td class="num" style="color:${p.p3 > 0 ? 'var(--amber)' : 'var(--text-muted)'};font-weight:800">${p.p3}</td>
          <td class="num" style="font-weight:800">${fmtVal(p.shortVal)}</td>
          <td class="num"><span class="pill ${p.esc > 0 ? 'blue' : 'green'}">${p.esc}</span></td>
        </tr>
      `).join('');
    }

    // Active Escalations Queue
    const tbEsc = document.getElementById('tb-inv-esc-list');
    if (tbEsc) {
      const stFlt = (document.getElementById('sel-inv-esc-st') as HTMLSelectElement | null)?.value || 'OPEN';
      const escList = (INV_ESC_LIST || []).filter((e: any) => {
        const st = String(e.Status || 'Open').trim().toLowerCase();
        if (stFlt === 'OPEN' && st === 'resolved') return false;
        if (stFlt === 'RESOLVED' && st !== 'resolved') return false;
        if (STATE.mf !== 'ALL' && e.Mini_Factory && drNormMFName(e.Mini_Factory) !== drNormMFName(STATE.mf)) return false;
        return true;
      });
      setTxt('inv-esc-board-title', `📋 INVENTORY SHORTAGE ESCALATIONS & RECOVERY ACTIONS (${escList.length})`);

      tbEsc.innerHTML = !escList.length
        ? `<tr><td colspan="10" class="center" style="padding:16px;color:var(--text-muted)">No inventory escalations logged under current status filter. Click "+ Escalate" on any short part in Shortage &amp; BOM Tower.</td></tr>`
        : escList.map((e: any) => {
            const st = e.Status || 'Open';
            const stCls = st === 'Resolved' ? 'st-Resolved' : st.includes('Progress') ? 'st-Progress' : 'st-Escalated';
            const sevCls = e.Severity === 'Critical' ? 'prio-Critical' : e.Severity === 'High' ? 'prio-High' : 'prio-Medium';
            const eidSafe = escHtml(e.Esc_ID).replace(/'/g, '&#39;');
            return `
              <tr>
                <td class="center"><span class="${sevCls}">${escHtml(e.Severity || 'High')}</span></td>
                <td><div style="font-weight:800;color:var(--blue)">${escHtml(e.RM_Part)}</div><div style="font-size:9.5px;color:var(--text-muted)">${escHtml(e.Description || '')}</div></td>
                <td><div style="font-weight:700">${escHtml(e.Supplier || '--')}</div><div style="font-size:9.5px;color:var(--text-muted)">${escHtml(e.Mini_Factory || '')} • ${escHtml(e.Planner || '')}</div></td>
                <td><span class="inv-tier-pill inv-P4">${escHtml(e.Reason_Category || '--')}</span></td>
                <td style="white-space:nowrap"><div style="font-weight:700">${e.ETA_Date ? escHtml(fmtDRDateDMY(e.ETA_Date)) : '--'}</div><div style="font-size:9.5px;color:var(--text-muted)">${escHtml(e.Committed_Qty || '--')}</div></td>
                <td class="wrap-cell">${escHtml(e.Action_Plan || '--')}</td>
                <td><span class="pill blue">${escHtml(e.Support_Needed || '--')}</span></td>
                <td style="font-weight:700">${escHtml(e.Action_Owner || e.Planner || '--')}</td>
                <td class="center"><span class="${stCls}">${escHtml(st)}</span></td>
                <td class="center" style="white-space:nowrap">
                  ${writable
                    ? `<button class="btn-edit" onclick="openEditInvEscModal('${eidSafe}')">Edit</button>
                       ${st !== 'Resolved' ? `<button class="btn-xs" style="background:var(--green);color:#fff;border-color:var(--green);" onclick="quickResolveInvEsc('${eidSafe}')" title="Mark Resolved">✓</button>` : ''}`
                    : `<span style="color:var(--text-muted);font-size:9.5px;">View</span>`}
                </td>
              </tr>
            `;
          }).join('');
    }
  }

  function openNewInvEscModal(partNo: string) {
    const DATA = getData();
    const rm = (DATA?.inventory?.rm_parts || []).find((x: any) => x.part === partNo);
    if (!rm) return;
    const setVal = (id: string, v: string) => { const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null; if (el) el.value = v; };
    const title = document.getElementById('modal-ie-title');
    if (title) title.textContent = `📋 Escalate Inventory Shortage — ${rm.part}`;
    setVal('ie-esc-id', '');
    setVal('ie-part', rm.part);
    setVal('ie-desc', rm.desc || '');
    setVal('ie-supplier', rm.supplier || '');
    setVal('ie-mf', rm.mf || '');
    setVal('ie-planner', rm.planner || '');
    setVal('ie-mf-pl', `${rm.mf || '--'}  /  ${rm.planner || '--'}`);
    setVal('ie-reason', 'Material Shortage');
    setVal('ie-sev', 'Critical');
    setVal('ie-eta', '');
    setVal('ie-qty', '');
    setVal('ie-action', rm.last_rem || '');
    setVal('ie-support', 'Regional Management');
    setVal('ie-owner', rm.planner || '');
    setVal('ie-status', 'Open');
    const delBtn = document.getElementById('btn-del-ie');
    if (delBtn) delBtn.style.display = 'none';
    document.getElementById('modal-inv-esc')?.classList.add('open');
  }

  function openEditInvEscModal(escId: string) {
    const ex = (INV_ESC_LIST || []).find((x: any) => x.Esc_ID === escId);
    if (!ex) return;
    const setVal = (id: string, v: string) => { const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null; if (el) el.value = v; };
    const title = document.getElementById('modal-ie-title');
    if (title) title.textContent = `📋 Edit Inventory Escalation — ${ex.RM_Part}`;
    setVal('ie-esc-id', ex.Esc_ID);
    setVal('ie-part', ex.RM_Part || '');
    setVal('ie-desc', ex.Description || '');
    setVal('ie-supplier', ex.Supplier || '');
    setVal('ie-mf', ex.Mini_Factory || '');
    setVal('ie-planner', ex.Planner || '');
    setVal('ie-mf-pl', `${ex.Mini_Factory || '--'}  /  ${ex.Planner || '--'}`);
    setVal('ie-reason', ex.Reason_Category || 'Material Shortage');
    setVal('ie-sev', ex.Severity || 'Critical');
    setVal('ie-eta', norm4MDateISO(ex.ETA_Date || ''));
    setVal('ie-qty', ex.Committed_Qty || '');
    setVal('ie-action', ex.Action_Plan || '');
    setVal('ie-support', ex.Support_Needed || 'Regional Management');
    setVal('ie-owner', ex.Action_Owner || '');
    setVal('ie-status', ex.Status || 'Open');
    const delBtn = document.getElementById('btn-del-ie');
    if (delBtn) delBtn.style.display = 'inline-block';
    document.getElementById('modal-inv-esc')?.classList.add('open');
  }

  function closeInvEscModal() {
    document.getElementById('modal-inv-esc')?.classList.remove('open');
  }

  async function saveInvEscModal() {
    const val = (id: string) => (document.getElementById(id) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null)?.value || '';
    const payload = {
      period: getPeriodYm(),
      Esc_ID: val('ie-esc-id') || `IESC_${Date.now()}`,
      RM_Part: val('ie-part'),
      Description: val('ie-desc'),
      Supplier: val('ie-supplier'),
      Mini_Factory: val('ie-mf'),
      Planner: val('ie-planner'),
      Reason_Category: val('ie-reason'),
      Severity: val('ie-sev'),
      ETA_Date: val('ie-eta'),
      Committed_Qty: val('ie-qty'),
      Action_Plan: val('ie-action'),
      Support_Needed: val('ie-support'),
      Action_Owner: val('ie-owner'),
      Status: val('ie-status'),
    };
    try {
      const resp = await apiFetch('/api/save_inv_esc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const j = await resp.json();
      if (!resp.ok || !j?.ok) {
        showV43Toast(j?.error || 'Could not save escalation.', true);
        return;
      }
      if (j.payload) setData(j.payload);
      if (Array.isArray(j.escalations)) INV_ESC_LIST = j.escalations;
      closeInvEscModal();
      renderInventoryTowerTab();
      showV43Toast(`Saved inventory escalation for ${payload.RM_Part}.`);
    } catch {
      showV43Toast('Network error saving escalation.', true);
    }
  }

  async function quickResolveInvEsc(escId: string) {
    const ex = INV_ESC_LIST.find((x: any) => x.Esc_ID === escId);
    if (!ex) return;
    try {
      const resp = await apiFetch('/api/save_inv_esc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...ex, Status: 'Resolved', period: getPeriodYm() }),
      });
      const j = await resp.json();
      if (!resp.ok || !j?.ok) {
        showV43Toast(j?.error || 'Could not resolve escalation.', true);
        return;
      }
      if (j.payload) setData(j.payload);
      if (Array.isArray(j.escalations)) INV_ESC_LIST = j.escalations;
      renderInventoryTowerTab();
      showV43Toast(`Marked escalation ${ex.RM_Part} as Resolved.`);
    } catch {
      showV43Toast('Network error updating escalation.', true);
    }
  }

  async function deleteInvEscModal() {
    const escId = (document.getElementById('ie-esc-id') as HTMLInputElement | null)?.value || '';
    if (!escId) return;
    try {
      const resp = await apiFetch('/api/delete_inv_esc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Esc_ID: escId, period: getPeriodYm() }),
      });
      const j = await resp.json();
      if (!resp.ok || !j?.ok) {
        showV43Toast(j?.error || 'Could not delete escalation.', true);
        return;
      }
      if (j.payload) setData(j.payload);
      if (Array.isArray(j.escalations)) INV_ESC_LIST = j.escalations;
      closeInvEscModal();
      renderInventoryTowerTab();
      showV43Toast('Deleted inventory escalation.');
    } catch {
      showV43Toast('Network error deleting escalation.', true);
    }
  }

  function downloadCsvRows(rows: any[][], filename: string) {
    const csv = rows.map((r) => r.map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = filename;
    a.click();
  }

  function exportInvShortageCSV() {
    const res = buildInventoryTowerData();
    if (!res) return;
    const rows: any[][] = [[
      'Risk Tier', 'RM Part', 'Description', 'Supplier', 'Origin', 'Mode', 'MF', 'Line', 'Planner', 'ABC',
      'Bal Req', 'Burn/Day', 'WH (002/902)', 'Line (100)', 'QI (917)', 'Hold', 'Usable Stock',
      'Shortage Qty', 'Shortage Value', 'DOH', 'GIT', 'ETA', 'Receipt TD', 'Inward Rate/d',
      'M+1 Req', 'M+1 Cov', 'FG Revenue at Risk', 'Active Escalation',
    ]];
    res.displayed.forEach((r) => {
      rows.push([
        r.tier_label, r.part, r.desc, r.supplier, r.loc_imp, r.mode, r.mf, r.line, r.planner, r.abc,
        r.bal_req.toFixed(0), r.burn_day.toFixed(1), r.wh_stk.toFixed(0), r.line_stk.toFixed(0),
        r.qi_stk.toFixed(0), r.hold_stk.toFixed(0), r.usable_stk.toFixed(0),
        r.shortage.toFixed(0), r.shortage_val.toFixed(2),
        r.doh === null ? 'NR' : r.doh.toFixed(1),
        r.git_qty.toFixed(0), r.git_eta, r.rec_td.toFixed(0), r.inward_rate.toFixed(1),
        r.m1_req.toFixed(0), r.m1_cov.toFixed(0), r.fg_rev_risk.toFixed(2),
        r.active_esc ? `${r.active_esc.Reason_Category}: ${r.active_esc.Action_Plan}` : r.last_rem,
      ]);
    });
    downloadCsvRows(rows, `Inventory_Shortage_Tower_${res.dmy || 'Report'}.csv`);
  }

  function exportInvWhereUsedCSV() {
    const res = buildInventoryTowerData();
    if (!res) return;
    const rows: any[][] = [[
      'Risk Tier', 'RM Part', 'RM Description', 'Supplier', 'RM Shortage Qty', 'RM DOH',
      'Consuming FG Part', 'Customer', 'Model', 'BOM Qty/Assy', 'FG Month Plan', 'FG Actual TD',
      'FG Bal to Produce', 'RM Bal Req from FG', 'FG Balance Revenue',
    ]];
    res.displayed.forEach((r) => {
      r.where_used.forEach((wu: any) => {
        rows.push([
          r.tier_label, r.part, r.desc, r.supplier, r.shortage.toFixed(0),
          r.doh === null ? 'NR' : r.doh.toFixed(1),
          wu.fg, wu.customer, wu.model, wu.qpa, wu.m0_plan.toFixed(0), wu.act_td.toFixed(0),
          wu.bal_prod.toFixed(0), wu.rm_bal_req.toFixed(0), wu.fg_bal_rev.toFixed(2),
        ]);
      });
    });
    downloadCsvRows(rows, `Inventory_WhereUsed_FG_Impact_${res.dmy || 'Report'}.csv`);
  }

  function buildPptxZipAndDownload(
    slides: Array<{ xml: string; imgs: Array<{ rId: string; name: string; dataUrl: string }> }>,
    filename: string,
    accentHex: string
  ) {
    const inToEmu = (v: number) => Math.round(v * 914400);
    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  ${slides.map((_, idx) => `<Override PartName="/ppt/slides/slide${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join('\n  ')}
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.slideLayout+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.slideMaster+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-theme+xml"/>
</Types>`;
    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`;
    const presXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>${slides.map((_, idx) => `<p:sldId id="${256 + idx}" r:id="rId${2 + idx}"/>`).join('')}</p:sldIdLst>
  <p:sldSz cx="${inToEmu(13.333)}" cy="${inToEmu(7.5)}"/>
  <p:notesSz cx="${inToEmu(7.5)}" cy="${inToEmu(10)}"/>
</p:presentation>`;
    const presRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  ${slides.map((_, idx) => `<Relationship Id="rId${2 + idx}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${idx + 1}.xml"/>`).join('\n  ')}
</Relationships>`;
    const masterXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
  <p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles>
</p:sldMaster>`;
    const masterRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`;
    const layoutXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">
  <p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>
</p:sldLayout>`;
    const layoutRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`;
    const themeXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Office Theme">
  <a:themeElements>
    <a:clrScheme name="Office">
      <a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1><a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="243B53"/></a:dk2><a:lt2><a:srgbClr val="F1F5F9"/></a:lt2>
      <a:accent1><a:srgbClr val="${accentHex}"/></a:accent1><a:accent2><a:srgbClr val="2F855A"/></a:accent2>
      <a:accent3><a:srgbClr val="B7791F"/></a:accent3><a:accent4><a:srgbClr val="4338CA"/></a:accent4>
      <a:accent5><a:srgbClr val="2C5282"/></a:accent5><a:accent6><a:srgbClr val="9B2C2C"/></a:accent6>
      <a:hlink><a:srgbClr val="0563C1"/></a:hlink><a:folHlink><a:srgbClr val="954F72"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="Office"><a:majorFont><a:latin typeface="Segoe UI"/></a:majorFont><a:minorFont><a:latin typeface="Segoe UI"/></a:minorFont></a:fontScheme>
    <a:fmtScheme name="Office"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
  </a:themeElements>
</a:theme>`;

    const zipEntries: Array<{ name: string; data: string | Uint8Array }> = [
      { name: '[Content_Types].xml', data: contentTypesXml },
      { name: '_rels/.rels', data: rootRelsXml },
      { name: 'ppt/presentation.xml', data: presXml },
      { name: 'ppt/_rels/presentation.xml.rels', data: presRelsXml },
      { name: 'ppt/slideMasters/slideMaster1.xml', data: masterXml },
      { name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', data: masterRelsXml },
      { name: 'ppt/slideLayouts/slideLayout1.xml', data: layoutXml },
      { name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', data: layoutRelsXml },
      { name: 'ppt/theme/theme1.xml', data: themeXml },
    ];
    slides.forEach((sl, idx) => {
      const sNum = idx + 1;
      const imgRels = sl.imgs.map((im) => `<Relationship Id="${im.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${im.name}"/>`).join('\n  ');
      const sRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  ${imgRels}
</Relationships>`;
      zipEntries.push({ name: `ppt/slides/slide${sNum}.xml`, data: sl.xml });
      zipEntries.push({ name: `ppt/slides/_rels/slide${sNum}.xml.rels`, data: sRels });
      sl.imgs.forEach((im) => zipEntries.push({ name: `ppt/media/${im.name}`, data: dataUrlToUint8Array(im.dataUrl) }));
    });
    const blob = buildStoredZipBlob(zipEntries);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  }

  function makePara(text: string, szPt: number, bold: boolean, colorHex: string, align = 'l') {
    if (!text) return `<a:p><a:pPr algn="${align}"/><a:endParaRPr lang="en-US" sz="${Math.round(szPt * 100)}"/></a:p>`;
    return `<a:p><a:pPr algn="${align}"/><a:r><a:rPr lang="en-US" sz="${Math.round(szPt * 100)}" b="${bold ? '1' : '0'}"><a:solidFill><a:srgbClr val="${colorHex}"/></a:solidFill><a:latin typeface="Segoe UI"/></a:rPr><a:t>${xmlEsc(text)}</a:t></a:r></a:p>`;
  }

  function makeTxBox(id: number, name: string, x: number, y: number, w: number, h: number, parasXml: string, fillHex: string | null = null) {
    const inToEmu = (v: number) => Math.round(v * 914400);
    const fillXml = fillHex ? `<a:solidFill><a:srgbClr val="${fillHex}"/></a:solidFill>` : `<a:noFill/>`;
    return `<p:sp>
      <p:nvSpPr><p:cNvPr id="${id}" name="${xmlEsc(name)}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
      <p:spPr><a:xfrm><a:off x="${inToEmu(x)}" y="${inToEmu(y)}"/><a:ext cx="${inToEmu(w)}" cy="${inToEmu(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${fillXml}<a:ln><a:noFill/></a:ln></p:spPr>
      <p:txBody><a:bodyPr wrap="square" lIns="91440" tIns="45720" rIns="91440" bIns="45720"/><a:lstStyle/>${parasXml}</p:txBody>
    </p:sp>`;
  }

  function makePic(id: number, name: string, rId: string, x: number, y: number, w: number, h: number) {
    const inToEmu = (v: number) => Math.round(v * 914400);
    return `<p:pic>
      <p:nvPicPr><p:cNvPr id="${id}" name="${xmlEsc(name)}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
      <p:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
      <p:spPr><a:xfrm><a:off x="${inToEmu(x)}" y="${inToEmu(y)}"/><a:ext cx="${inToEmu(w)}" cy="${inToEmu(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
    </p:pic>`;
  }

  function wrapSlide(bgHex: string, shapesXml: string) {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="${bgHex}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>
    <p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapesXml}</p:spTree>
  </p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
  }

  function downloadInventoryTowerPPTX() {
    const res = buildInventoryTowerData();
    if (!res) return;
    const { dmy, kpi, displayed } = res;
    const unitLbl = scaleUnitLabel();

    const c = document.createElement('canvas');
    const W = 1800, H = 700;
    c.width = W * 2; c.height = H * 2;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.scale(2, 2);
    ctx.fillStyle = '#f1f5f9'; // design-guard-allow
    ctx.fillRect(0, 0, W, H);

    const kw = (W - 48) / 4;
    const kpis = [
      { lbl: 'CURRENT MONTH SHORTAGES', main: `${kpi.shortCnt} Parts`, sub: `Shortage Val: ${fmtVal(kpi.shortVal)}`, col: '#9b2c2c' }, // design-guard-allow
      { lbl: 'CRITICAL DOH (< 3 DAYS)', main: `${kpi.doh3Cnt} Parts`, sub: `Zero Stock: ${kpi.zeroCnt}  |  Monitor: ${kpi.monCnt}`, col: '#b7791f' }, // design-guard-allow
      { lbl: 'QI / HOLD QUICK-WIN UNLOCKS', main: `${kpi.qiUnlockCnt} Parts`, sub: `Stock in 917/Hold: ${fmtQty(kpi.qiUnlockQty)} Nos`, col: '#4338ca' }, // design-guard-allow
      { lbl: 'FG REVENUE AT RISK', main: fmtVal(kpi.blockedFGRev), sub: `${kpi.blockedFGCnt} Blocked FGs (${unitLbl})`, col: '#2c5282' }, // design-guard-allow
    ];
    kpis.forEach((k, idx) => {
      const kx = idx * (kw + 16);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(kx, 0, kw, 94); // design-guard-allow
      ctx.strokeStyle = '#cbd5e1'; ctx.strokeRect(kx, 0, kw, 94); // design-guard-allow
      ctx.fillStyle = k.col; ctx.fillRect(kx, 0, 6, 94);
      ctx.fillStyle = '#475569'; ctx.font = 'bold 12px Segoe UI, Arial, sans-serif'; // design-guard-allow
      ctx.fillText(k.lbl, kx + 16, 24);
      ctx.fillStyle = '#0f172a'; ctx.font = 'bold 23px Segoe UI, Arial, sans-serif'; // design-guard-allow
      ctx.fillText(k.main, kx + 16, 56);
      ctx.fillStyle = '#475569'; ctx.font = 'bold 12px Segoe UI, Arial, sans-serif'; // design-guard-allow
      ctx.fillText(k.sub, kx + 16, 80);
    });

    const ty = 112;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, ty, W, H - ty); // design-guard-allow
    ctx.strokeStyle = '#cbd5e1'; ctx.strokeRect(0, ty, W, H - ty); // design-guard-allow
    ctx.fillStyle = '#334e68'; ctx.fillRect(0, ty, W, 38); // design-guard-allow
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14.5px Segoe UI, Arial, sans-serif'; // design-guard-allow
    ctx.fillText(`TOP CRITICAL RM/PM SHORTAGES & ESCALATION STATUS — ${dmy} (Bal WD: ${kpi.balWD})`, 16, ty + 25);

    const cols: Array<{ lbl: string; x: number; align: CanvasTextAlign }> = [
      { lbl: 'Tier', x: 14, align: 'left' }, { lbl: 'RM Part', x: 120, align: 'left' },
      { lbl: 'Description', x: 265, align: 'left' }, { lbl: 'Supplier', x: 520, align: 'left' },
      { lbl: 'MF', x: 755, align: 'left' }, { lbl: 'Bal Req', x: 920, align: 'right' },
      { lbl: 'Usable', x: 1030, align: 'right' }, { lbl: 'Shortage', x: 1150, align: 'right' },
      { lbl: 'DOH', x: 1245, align: 'right' }, { lbl: 'FG Rev Risk', x: 1395, align: 'right' },
      { lbl: 'Planner / Action', x: 1420, align: 'left' },
    ];
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(0, ty + 38, W, 32); // design-guard-allow
    ctx.fillStyle = '#0f172a'; ctx.font = 'bold 12.5px Segoe UI, Arial, sans-serif'; // design-guard-allow
    cols.forEach((col) => { ctx.textAlign = col.align; ctx.fillText(col.lbl, col.x, ty + 59); });

    const rows = displayed.slice(0, 12);
    const rowH = Math.max(36, Math.floor((H - ty - 74) / Math.max(1, rows.length)));
    let ry = ty + 70;
    rows.forEach((r, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#f8fafc'; // design-guard-allow
      ctx.fillRect(0, ry, W, rowH);
      ctx.strokeStyle = '#e2e8f0'; ctx.strokeRect(0, ry, W, rowH); // design-guard-allow
      const ym = ry + Math.floor(rowH / 2) + 4;
      const actTxt = r.active_esc ? `${r.planner}: ${r.active_esc.Action_Plan}` : `${r.planner}: ${r.last_rem || '--'}`;
      const vals = [
        r.tier_label, r.part, String(r.desc || '').slice(0, 24), String(r.supplier || '').slice(0, 22),
        drNormMFName(r.mf), fmtQty(r.bal_req), fmtQty(r.usable_stk),
        (r.shortage >= 0 ? '+' : '') + fmtQty(r.shortage),
        r.doh === null ? 'NR' : r.doh.toFixed(1) + 'd',
        r.fg_rev_risk > 0 ? fmtVal(r.fg_rev_risk) : '--',
        actTxt.slice(0, 42),
      ];
      vals.forEach((v, ci) => {
        ctx.textAlign = cols[ci].align;
        ctx.font = (ci === 0 || ci === 1 || ci === 7 || ci === 8) ? 'bold 12.5px Segoe UI, Arial, sans-serif' : '12px Segoe UI, Arial, sans-serif';
        if (ci === 0) ctx.fillStyle = r.tier === 'P1' ? '#9b2c2c' : r.tier === 'P2' ? '#4338ca' : '#92400e'; // design-guard-allow
        else if (ci === 1) ctx.fillStyle = '#1d4ed8'; // design-guard-allow
        else if (ci === 7 || ci === 8) ctx.fillStyle = r.shortage < 0 ? '#9b2c2c' : '#059669'; // design-guard-allow
        else if (ci === 9) ctx.fillStyle = '#2c5282'; // design-guard-allow
        else ctx.fillStyle = '#0f172a'; // design-guard-allow
        ctx.fillText(String(v), cols[ci].x, ym);
      });
      ry += rowH;
    });
    const ovPng = c.toDataURL('image/png');

    buildPptxZipAndDownload(
      [
        {
          xml: wrapSlide('FFFFFF',
            makeTxBox(2, 'BarTop', 0, 0, 13.333, 0.25, makePara('', 10, false, '334E68'), '334E68') +
            makeTxBox(3, 'CoverT', 0.85, 2.2, 11.6, 1.4,
              makePara(`Proactive Inventory & Shortage Escalation : ${dmy}`, 32, true, '243B53', 'l') +
              makePara('AUTOMATED BOM EXPLOSION • MULTI-SLOC MB52 • FG REVENUE-AT-RISK', 16, true, '2F855A', 'l')
            ) +
            makeTxBox(4, 'CoverM', 0.85, 3.85, 11.6, 1.3,
              makePara(`Current Month Shortages: ${kpi.shortCnt} Parts (${fmtVal(kpi.shortVal)})  |  FG Revenue at Risk: ${fmtVal(kpi.blockedFGRev)}`, 12.5, true, '334E68', 'l') +
              makePara(`Balance Working Days: ${kpi.balWD}  |  Zero-Stock Blockers: ${kpi.zeroCnt}  |  QI/Hold Quick-Win Unlocks: ${kpi.qiUnlockCnt}`, 11.5, false, '475569', 'l')
            ) +
            makeTxBox(5, 'CoverF', 0, 7.15, 13.333, 0.35, makePara('Proactive Inventory Control Tower', 10, true, 'FFFFFF', 'r'), '243B53')
          ),
          imgs: [],
        },
        {
          xml: wrapSlide('F1F5F9',
            makeTxBox(2, 'HdrBg', 0, 0, 13.333, 0.64, makePara('', 10, false, '334E68'), '334E68') +
            makeTxBox(3, 'HdrT', 0.22, 0.06, 9.6, 0.34, makePara(`Proactive Inventory Shortage & Escalation Tower (${dmy})`, 15, true, 'FFFFFF', 'l')) +
            makeTxBox(4, 'HdrS', 0.22, 0.38, 9.6, 0.24, makePara('Auto-Prioritized by DOH (<3d), Zero-Stock Blockers, QI Quick-Win Unlocks & FG Revenue at Risk', 9.5, false, 'D9E2EC', 'l')) +
            makeTxBox(5, 'Badge', 9.85, 0.10, 3.26, 0.44, makePara('INVENTORY TOWER', 11.5, true, '243B53', 'c'), 'DCE8F2') +
            makePic(6, 'InvOv', 'rId2', 0.24, 0.74, 12.85, 6.18) +
            makeTxBox(7, 'FtrL', 0.24, 7.05, 8.8, 0.30, makePara('RM_Part_Master + BOM_Master + MB52 + MB51', 8.5, false, '64748B', 'l')) +
            makeTxBox(8, 'FtrR', 10.5, 7.05, 2.55, 0.30, makePara('Inventory Escalations', 9.5, true, '334E68', 'r'))
          ),
          imgs: [{ rId: 'rId2', name: 'inv_overview.png', dataUrl: ovPng }],
        },
      ],
      `Inventory_Shortage_Tower_${dmy || 'Report'}.pptx`,
      '334E68'
    );
  }

  // ==========================================================================
  // TAB 12: AUTOMATED 3-MONTH MANPOWER CALCULATION, LINE UTILIZATION & OT ARF
  // ==========================================================================
  const ARF_SIGN_STORAGE_KEY = 'mis_arf_signatories_v1';
  const DEFAULT_ARF_SIGNATORIES: Array<{ key: string; role: string; inputId: string; defaultName: string }> = [
    { key: 'initiator', role: 'Initiator', inputId: 'inp-arf-sig-initiator', defaultName: 'Anand Mishra / Shrikant B.' },
    { key: 'approved', role: 'Approved By', inputId: 'inp-arf-sig-approved', defaultName: 'Anil Kori' },
    { key: 'controller', role: 'Controller', inputId: 'inp-arf-sig-controller', defaultName: 'Pankaj K' },
    { key: 'hr', role: 'HR', inputId: 'inp-arf-sig-hr', defaultName: 'Mr. Vikram Mhaske' },
    { key: 'cfo', role: 'CFO', inputId: 'inp-arf-sig-cfo', defaultName: 'Manas Bhatta' },
    { key: 'md', role: 'MD', inputId: 'inp-arf-sig-md', defaultName: 'Ratan Mohapatra' },
  ];

  function loadARFSignatories(): Array<{ key: string; role: string; name: string }> {
    let saved: Record<string, string> = {};
    try {
      const raw = window.localStorage.getItem(ARF_SIGN_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') saved = parsed;
      }
    } catch {
      saved = {};
    }
    return DEFAULT_ARF_SIGNATORIES.map((s) => ({
      key: s.key,
      role: s.role,
      name: typeof saved[s.key] === 'string' && saved[s.key].trim() !== '' ? saved[s.key] : s.defaultName,
    }));
  }

  function hydrateARFSignatories() {
    const list = loadARFSignatories();
    DEFAULT_ARF_SIGNATORIES.forEach((def, i) => {
      const el = document.getElementById(def.inputId) as HTMLInputElement | null;
      if (el && document.activeElement !== el) {
        el.value = list[i].name;
      }
    });
  }

  function saveARFSignatory(key: string, value: string) {
    let saved: Record<string, string> = {};
    try {
      const raw = window.localStorage.getItem(ARF_SIGN_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') saved = parsed;
      }
    } catch {
      saved = {};
    }
    saved[key] = String(value ?? '');
    try {
      window.localStorage.setItem(ARF_SIGN_STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // ignore storage quota errors
    }
  }

  function resetARFSignatories() {
    try {
      window.localStorage.removeItem(ARF_SIGN_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    DEFAULT_ARF_SIGNATORIES.forEach((def) => {
      const el = document.getElementById(def.inputId) as HTMLInputElement | null;
      if (el) el.value = def.defaultName;
    });
    showV43Toast('Default ARF signatory names restored.');
  }

  function setMPCSubView(v: string) {
    const STATE = getState();
    STATE.mpcSubView = v || 'SUMMARY';
    const map: Record<string, string> = {
      SUMMARY: 'btn-mpc-sub-sum',
      UTIL: 'btn-mpc-sub-util',
      PARTS: 'btn-mpc-sub-parts',
      ARF: 'btn-mpc-sub-arf',
      ALL: 'btn-mpc-sub-all',
    };
    Object.entries(map).forEach(([k, id]) => {
      document.getElementById(id)?.classList.toggle('active', STATE.mpcSubView === k);
    });
    const isAll = STATE.mpcSubView === 'ALL';
    const show = (id: string, on: boolean) => { const el = document.getElementById(id); if (el) el.style.display = on ? 'block' : 'none'; };
    show('sec-mpc-sum', isAll || STATE.mpcSubView === 'SUMMARY');
    show('sec-mpc-util', isAll || STATE.mpcSubView === 'UTIL');
    show('sec-mpc-parts', isAll || STATE.mpcSubView === 'PARTS');
    show('sec-mpc-arf', isAll || STATE.mpcSubView === 'ARF');
    renderMPCalcTab();
  }

  function drillMPCToMF(mfName: string) {
    const STATE = getState();
    STATE.mf = mfName || 'ALL';
    STATE.line = 'ALL';
    const selMf = document.getElementById('sel-mf') as HTMLSelectElement | null;
    if (selMf) selMf.value = STATE.mf;
    const selLn = document.getElementById('sel-line') as HTMLSelectElement | null;
    if (selLn) selLn.value = 'ALL';
    setMPCSubView('PARTS');
  }

  function toggleMPCLineDrill(lineName: string) {
    const STATE = getState();
    if (!Array.isArray(STATE.mpcExpandedLines)) STATE.mpcExpandedLines = [];
    const idx = STATE.mpcExpandedLines.indexOf(lineName);
    if (idx >= 0) STATE.mpcExpandedLines.splice(idx, 1);
    else STATE.mpcExpandedLines.push(lineName);
    renderMPCalcTab();
  }

  function resetMPCWhatIf() {
    const mc = getData()?.mp_calc;
    if (mc && mc.months) {
      [0, 1, 2].forEach((i) => {
        const el = document.getElementById('inp-mpc-wd' + i) as HTMLInputElement | null;
        if (el && mc.months[i]) el.value = String(mc.months[i].wd || 25);
      });
    }
    const setV = (id: string, v: string) => { const el = document.getElementById(id) as HTMLInputElement | null; if (el) el.value = v; };
    setV('inp-mpc-abs', '12');
    setV('inp-mpc-shrs', '7.5');
    setV('inp-mpc-oeeadj', '0');
    renderMPCalcTab();
  }

  function toggleMPCalcPresentMode() {
    const pnl = document.getElementById('pnl-mp-calc');
    const btn = document.getElementById('btn-mpc-present');
    if (!pnl) return;
    const isNow = !pnl.classList.contains('dr-present-mode');
    pnl.classList.toggle('dr-present-mode', isNow);
    pnl.classList.remove('collapsed');
    if (btn) {
      btn.textContent = isNow ? '✕ Exit Present' : '🖥️ Present View';
      btn.classList.toggle('btn-present-active', isNow);
    }
  }

  function exitMPCalcPresentMode() {
    const pnl = document.getElementById('pnl-mp-calc');
    const btn = document.getElementById('btn-mpc-present');
    if (pnl && pnl.classList.contains('dr-present-mode')) {
      pnl.classList.remove('dr-present-mode');
      if (btn) {
        btn.textContent = '🖥️ Present View';
        btn.classList.remove('btn-present-active');
      }
    }
  }

  function intFmt(n: number): string {
    return Math.ceil(Number(n) || 0).toLocaleString('en-IN');
  }

  function intVal(n: number): number {
    const v = Number(n) || 0;
    return v === 0 ? 0 : Math.ceil(v);
  }

  function intDelta(n: number): number {
    return Math.round(Number(n) || 0);
  }

  function normEmpDept(rawDept: unknown): string {
    const d = String(rawDept || 'Shared').trim();
    const u = d.toUpperCase();
    if (u === 'MF1' || u === 'MF01' || u === 'M1') return 'MF1';
    if (u === 'MF2' || u === 'MF02' || u === 'M2') return 'MF2';
    if (u === 'MF3' || u === 'MF03' || u === 'M3') return 'MF3';
    if (u === 'MC' || u === 'M/C' || u.includes('MACH')) return 'Machining';
    return d || 'Shared';
  }

  function isActiveStatus(status: unknown): boolean {
    const s = String(status || 'Active').trim().toLowerCase();
    return !['left', 'inactive', 'resigned', 'terminated'].includes(s);
  }

  function updateLocalOverrideBanner() {
    const st = document.getElementById('mpc-local-upload-status');
    const clr = document.getElementById('btn-mpc-clear-local');
    const names = Object.entries(LOCAL_OVERRIDE.fileNames)
      .filter(([, v]) => Boolean(v))
      .map(([k, v]) => `${k === 'emp' ? 'Emp' : k === 'demand' ? 'Demand' : k === 'routing' ? 'Routing' : 'Policy'}: ${v}`);
    if (st) {
      st.textContent = names.length
        ? `Preview-only (not saved to server) — ${names.join(' • ')}`
        : 'Synced with server period files';
      st.style.color = names.length ? '#b45309' : 'var(--text-muted)'; // design-guard-allow
    }
    if (clr) clr.style.display = names.length ? 'inline-flex' : 'none';
  }

  function clearMPCalcLocalOverrides() {
    LOCAL_OVERRIDE.demand = undefined;
    LOCAL_OVERRIDE.employees = undefined;
    LOCAL_OVERRIDE.routings = undefined;
    LOCAL_OVERRIDE.lines = undefined;
    LOCAL_OVERRIDE.mfPolicies = undefined;
    LOCAL_OVERRIDE.fileNames = {};
    updateLocalOverrideBanner();
    renderMPCalcTab();
    showV43Toast('Cleared preview overrides; reverted to server period files.');
  }

  async function handleMPCalcTemplateUpload(fileList: FileList | null, kind: 'demand' | 'emp' | 'routing' | 'policy') {
    const file = fileList?.[0];
    if (!file) return;
    const datasetIdMap: Record<'demand' | 'emp' | 'routing' | 'policy', string> = {
      demand: 'demand',
      emp: 'emp_tenure',
      routing: 'mp_routing',
      policy: 'line_policy',
    };
    const canUpload = canUploadMPCalc ? canUploadMPCalc() : canSaveMpReq();
    if (canUpload) {
      const st = document.getElementById('mpc-local-upload-status');
      if (st) {
        st.textContent = `Uploading ${file.name} to server period...`;
        st.style.color = '#0f766e'; // design-guard-allow
      }
      try {
        const fd = new FormData();
        fd.append('period', getPeriodYm());
        fd.append('id', datasetIdMap[kind]);
        fd.append('file', file);
        const res = await apiFetch('/api/data-hub/upload', { method: 'POST', body: fd });
        const j = await res.json().catch(() => ({} as any));
        if (!res.ok || !j?.ok) {
          throw new Error(j?.error || `Server returned ${res.status}`);
        }
        LOCAL_OVERRIDE.demand = undefined;
        LOCAL_OVERRIDE.employees = undefined;
        LOCAL_OVERRIDE.routings = undefined;
        LOCAL_OVERRIDE.lines = undefined;
        LOCAL_OVERRIDE.mfPolicies = undefined;
        LOCAL_OVERRIDE.fileNames = {};
        if (reloadData) {
          await reloadData();
        } else if (j.payload) {
          setData(j.payload);
        }
        updateLocalOverrideBanner();
        renderMPCalcTab();
        showV43Toast(`Saved ${file.name} to server (${getPeriodYm()}) and updated all tabs.`);
      } catch (err: any) {
        updateLocalOverrideBanner();
        showV43Toast(`Upload failed for ${file.name}: ${err?.message || 'server error'}`, true);
      }
      return;
    }

    // Read-only preview fallback for roles without Data Hub upload permission
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      if (kind === 'demand') {
        const parsed = parseUnifiedDemandWorkbook(wb);
        LOCAL_OVERRIDE.demand = parsed;
        LOCAL_OVERRIDE.fileNames.demand = file.name;
        [0, 1, 2].forEach((i) => {
          const el = document.getElementById('inp-mpc-wd' + i) as HTMLInputElement | null;
          if (el && parsed.months[i]) el.value = String(parsed.months[i].wd);
        });
        showV43Toast(`Preview-only (not saved to server): ${file.name} (${Object.keys(parsed.m0).length} M0 parts)`);
      } else if (kind === 'emp') {
        const parsed = parseEmployeeMasterWorkbook(wb);
        LOCAL_OVERRIDE.employees = parsed;
        LOCAL_OVERRIDE.fileNames.emp = file.name;
        const hc = parsed.filter((e) => e.includeHC).length;
        showV43Toast(`Preview-only (not saved to server): ${file.name} (${hc} active shopfloor HC)`);
      } else if (kind === 'routing') {
        const parsed = parseRoutingMasterWorkbook(wb);
        LOCAL_OVERRIDE.routings = parsed;
        LOCAL_OVERRIDE.fileNames.routing = file.name;
        showV43Toast(`Preview-only (not saved to server): ${file.name} (${parsed.length} parts)`);
      } else if (kind === 'policy') {
        const parsed = parseLinePolicyWorkbook(wb);
        LOCAL_OVERRIDE.lines = parsed.lines;
        LOCAL_OVERRIDE.mfPolicies = parsed.mfPolicies;
        LOCAL_OVERRIDE.fileNames.policy = file.name;
        showV43Toast(`Preview-only (not saved to server): ${file.name} (${parsed.lines.length} lines, ${parsed.mfPolicies.length} MF policies)`);
      }
      updateLocalOverrideBanner();
      renderMPCalcTab();
    } catch (err: any) {
      showV43Toast(`Could not parse ${file.name}: ${err?.message || 'invalid Excel file'}`, true);
    }
  }

  function buildMPCalcData(): {
    engineRes: ManpowerCalcResult;
    months: Array<MonthConfig & { mm_key?: string; ym_key?: string }>;
    wds: [number, number, number];
    absPct: number;
    shHrs: number;
    oeeAdj: number;
    unmapped: Array<{ mf: string; line?: string; part: string; desc: string; demand_m0: number; sales_val: number }>;
    availEmpCount: number;
    empFileLabel: string;
    demFileLabel: string;
  } | null {
    const DATA = getData();
    const STATE = getState();
    const mc = DATA?.mp_calc;

    const hasServerRoutings = Boolean(mc?.available && Array.isArray(mc?.routings) && mc.routings.length > 0);
    const hasLocalRoutings = Boolean(LOCAL_OVERRIDE.routings && LOCAL_OVERRIDE.routings.length > 0);
    if (!hasServerRoutings && !hasLocalRoutings) return null;

    const getVal = (id: string) => (document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null)?.value;

    // Build base months (prefer local Demand.xlsx Horizon_Config -> server mc.months -> DEFAULT_MONTHS)
    const rawMonths: Array<MonthConfig & { mm_key?: string; ym_key?: string }> = [0, 1, 2].map((i) => {
      const defM = DEFAULT_MONTHS[i];
      const srvM = mc?.months?.[i];
      const locM = LOCAL_OVERRIDE.demand?.months?.[i];
      const base = locM || (srvM
        ? {
            horizon: (`M${i}`) as 'M0' | 'M1' | 'M2',
            label: String(srvM.label || defM.label),
            wd: Math.max(1, Math.round(Number(srvM.wd || defM.wd))),
            shiftsPerDay: Math.max(1, Math.round(Number(srvM.shifts_day || srvM.shifts_per_day || 3))),
          }
        : defM);
      return { ...base, mm_key: srvM?.mm_key, ym_key: srvM?.ym_key };
    });

    const wd0 = Math.max(1, Math.round(Number(getVal('inp-mpc-wd0') || rawMonths[0].wd || 27)));
    const wd1 = Math.max(1, Math.round(Number(getVal('inp-mpc-wd1') || rawMonths[1].wd || 25)));
    const wd2 = Math.max(1, Math.round(Number(getVal('inp-mpc-wd2') || rawMonths[2].wd || 24)));
    const wds: [number, number, number] = [wd0, wd1, wd2];
    const absPct = Math.max(0, Number(getVal('inp-mpc-abs') ?? 12));
    const shHrs = Math.max(1, Number(getVal('inp-mpc-shrs') || 7.5));
    const oeeAdj = Number(getVal('inp-mpc-oeeadj') || 0);

    const monthsOverride: [MonthConfig, MonthConfig, MonthConfig] = [
      { ...rawMonths[0], wd: wd0 },
      { ...rawMonths[1], wd: wd1 },
      { ...rawMonths[2], wd: wd2 },
    ];
    const months = rawMonths.map((m, i) => ({ ...m, wd: wds[i] }));

    // Build single-source livePriceMap from server routings
    const livePriceMap: Record<string, number> = {};
    if (Array.isArray(mc?.routings)) {
      mc.routings.forEach((rt: any) => {
        const key = String(rt.part || '').trim();
        const up = Number(rt.unit_price || 0);
        if (key && up > 0) livePriceMap[key] = up;
      });
    }

    // Build routings (Local upload overrides server)
    const routings: PartRouting[] = hasLocalRoutings
      ? LOCAL_OVERRIDE.routings!
      : (mc.routings || [])
          .filter((rt: any) => rt.is_active !== false)
          .map((rt: any) => ({
            mf: normMF(rt.mf),
            part: String(rt.part || '').trim(),
            rawPart: String(rt.raw_part || rt.part || '').trim(),
            childPart: String(rt.child_part || '').trim(),
            desc: String(rt.desc || '').trim(),
            category: String(rt.category || '').trim(),
            customer: String(rt.customer || '').trim(),
            l1: String(rt.l1 || '').trim(),
            l1CT: Number(rt.l1_ct || 0),
            l2: String(rt.l2 || '').trim(),
            l2CT: Number(rt.l2_ct || 0),
            l3: String(rt.l3 || '').trim(),
            l3CT: Number(rt.l3_ct || 0),
            fst: Number(rt.fst || 0),
            oeeM0: Number(rt.oee_m0 || 80),
            oeeM1: Number(rt.oee_m1 || rt.oee_m0 || 80),
            oeeM2: Number(rt.oee_m2 || rt.oee_m1 || rt.oee_m0 || 80),
            stages: String(rt.stages || '').trim(),
            fwFst: Number(rt.fw_fst || 0),
          }));

    // Single-source Demand.xlsx (Local upload overrides server live_m0/m1/m2)
    let demand: UnifiedDemandData;
    let demFileLabel = 'Demand.xlsx';
    if (LOCAL_OVERRIDE.demand) {
      demand = LOCAL_OVERRIDE.demand;
      demFileLabel = LOCAL_OVERRIDE.fileNames.demand || 'Demand.xlsx';
    } else {
      const m0: Record<string, number> = {};
      const m1: Record<string, number> = {};
      const m2: Record<string, number> = {};
      const meta: Record<string, { mf: string; desc: string; customer: string }> = {};

      if (mc?.demand_3mo && typeof mc.demand_3mo === 'object') {
        Object.assign(m0, mc.demand_3mo.m0 || {});
        Object.assign(m1, mc.demand_3mo.m1 || {});
        Object.assign(m2, mc.demand_3mo.m2 || {});
        Object.assign(meta, mc.demand_3mo.meta || {});
      }
      (mc?.routings || []).forEach((rt: any) => {
        const pt = String(rt.part || '').trim();
        if (!pt) return;
        if (m0[pt] === undefined && Number(rt.live_m0 || 0) > 0) m0[pt] = Number(rt.live_m0 || 0);
        if (m1[pt] === undefined && Number(rt.live_m1 || 0) > 0) m1[pt] = Number(rt.live_m1 || 0);
        if (m2[pt] === undefined && Number(rt.live_m2 || 0) > 0) m2[pt] = Number(rt.live_m2 || 0);
        if (!meta[pt]) meta[pt] = { mf: String(rt.mf || ''), desc: String(rt.desc || pt), customer: String(rt.customer || '') };
      });
      demand = { m0, m1, m2, meta, months: monthsOverride };
    }

    // Lines & MF Policies (Local upload overrides server -> defaults)
    const lines: LinePolicy[] =
      LOCAL_OVERRIDE.lines && LOCAL_OVERRIDE.lines.length
        ? LOCAL_OVERRIDE.lines
        : Array.isArray(mc?.lines) && mc.lines.length
          ? mc.lines.map((l: any) => ({
              mf: normMF(l.mf),
              line: String(l.line || '').trim(),
              lossFactor: Number(l.loss_factor || 1.18),
              netHrsShift: Number(l.net_hrs_shift || 7.4),
              shiftsPerDay: Math.max(1, Math.round(Number(l.shifts_day || 3))),
              femaleOps: Math.round(Number(l.female_ops || 0)),
            }))
          : DEFAULT_LINES;

    const mfPolicies: MFPolicy[] =
      LOCAL_OVERRIDE.mfPolicies && LOCAL_OVERRIDE.mfPolicies.length
        ? LOCAL_OVERRIDE.mfPolicies
        : Array.isArray(mc?.mf_policies) && mc.mf_policies.length
          ? mc.mf_policies.map((p: any) => ({
              mf: normMF(p.mf),
              tl: Math.round(Number(p.tl || 4)),
              absPct: Number(p.abs_pct ?? 12),
              opHrsShift: Number(p.op_hrs_shift || 7.5),
              ieM0: Math.round(Number(p.ie_m0 || 0)),
              ieM1: Math.round(Number(p.ie_m1 || 0)),
              ieM2: Math.round(Number(p.ie_m2 || 0)),
              qaHC: Math.round(Number(p.qa_hc || 0)),
              skATgt: Number(p.sk_a_tgt ?? 40),
              skBTgt: Number(p.sk_b_tgt ?? 30),
              skCTgt: Number(p.sk_c_tgt ?? 30),
              otPermPct: Number(p.ot_perm_pct ?? 40),
              otPermRate: Number(p.ot_perm_rate ?? 268),
              otTempPct: Number(p.ot_temp_pct ?? 60),
              otTempRate: Number(p.ot_temp_rate ?? 145),
            }))
          : DEFAULT_MF_POLICIES;

    // Single-source Employee_Master.xlsx (Local upload overrides server)
    let employees: EmployeeMasterRow[];
    let empFileLabel = 'Employee_Master.xlsx';
    if (LOCAL_OVERRIDE.employees) {
      employees = LOCAL_OVERRIDE.employees;
      empFileLabel = LOCAL_OVERRIDE.fileNames.emp || 'Employee_Master.xlsx';
    } else {
      employees = (mc?.employees || [])
        .filter((e: any) => isActiveStatus(e.status))
        .map((e: any) => {
          const dept = normEmpDept(e.dept);
          const category = String(e.category || e.cat || 'Contract').trim();
          const includeHC =
            typeof e.include_hc === 'boolean'
              ? e.include_hc
              : ['MF1', 'MF2', 'MF3', 'Machining'].includes(dept) && category.toLowerCase() !== 'white collar';
          return {
            empNo: String(e.emp_no || '').trim(),
            name: String(e.name || '').trim(),
            dept,
            category,
            doj: String(e.doj || '').trim(),
            includeHC,
            status: String(e.status || 'Active').trim() || 'Active',
          };
        });
    }

    const availEmpCount = employees.filter((e) => e.includeHC && ['MF1', 'MF2', 'MF3', 'Machining'].includes(e.dept)).length;

    const arfHzRaw = Number(getVal('sel-arf-horizon') || 0);
    const arfHorizonIdx = (arfHzRaw === 1 ? 1 : arfHzRaw === 2 ? 2 : 0) as 0 | 1 | 2;
    const otPermPct = Math.max(0, Math.min(100, Number(getVal('inp-arf-pratio') ?? 40)));
    const otTempPct = Math.max(0, Math.min(100, Number(getVal('inp-arf-tratio') ?? 60)));
    const otPermRate = Math.max(0, Number(getVal('inp-arf-prate') ?? 268));
    const otTempRate = Math.max(0, Number(getVal('inp-arf-trate') ?? 145));

    const refIso = STATE.selectedDate || DATA?.meta?.default_ref_date || new Date().toISOString().slice(0, 10);

    const engineRes = computeManpowerPlan({
      demand,
      routings,
      lines,
      mfPolicies,
      employees,
      monthsOverride,
      absPctOverride: absPct,
      shiftHrsOverride: shHrs,
      oeeAdjPct: oeeAdj,
      arfHorizonIdx,
      otPermPct,
      otPermRate,
      otTempPct,
      otTempRate,
      selectedDateISO: refIso,
      livePriceMap,
    });

    const srvUnmappedByPart = new Map<string, any>();
    if (!LOCAL_OVERRIDE.demand && Array.isArray(mc?.unmapped_demand)) {
      mc.unmapped_demand.forEach((u: any) => srvUnmappedByPart.set(String(u.part || ''), u));
    }
    const unmapped = engineRes.unmappedDemand.map((u) => {
      const su = srvUnmappedByPart.get(u.part);
      return {
        mf: u.mf,
        line: su?.line || '--',
        part: u.part,
        desc: u.desc,
        demand_m0: intVal(u.demandM0),
        sales_val: Number(su?.sales_val || 0),
      };
    });

    return {
      engineRes,
      months,
      wds,
      absPct,
      shHrs,
      oeeAdj,
      unmapped,
      availEmpCount,
      empFileLabel,
      demFileLabel,
    };
  }

  function renderFinalReportTableHTML(res: ManpowerCalcResult): string {
    const [m0, m1, m2] = res.months;
    const cellStyle = 'border:1px solid #000000;padding:4px 8px;text-align:center;color:#000000;background:#FFFFFF;';
    const negCellStyle = 'border:1px solid #000000;padding:4px 8px;text-align:center;color:#9C0006;background:#FFC7CE;font-weight:700;';
    const secStyle = 'border:1px solid #000000;padding:4px 8px;text-align:center;font-weight:700;color:#000000;background:#FFFFFF;';
    const dCell = (v: number) => `<td style="${v < 0 ? negCellStyle : cellStyle}">${v}</td>`;
    const nCell = (v: number, bold = false) => `<td style="${cellStyle}${bold ? 'font-weight:700;' : ''}">${v}</td>`;
    return `
      <table style="width:100%;border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:12.5px;border:1.5px solid #000000;background:#FFFFFF;">
        <thead>
          <tr>
            <th colspan="4" style="background:#00B0F0;color:#000000;font-size:15px;font-weight:700;text-align:center;border:1.5px solid #000000;padding:7px 8px;">Next 3 Months Manpower Planning</th>
          </tr>
        </thead>
        <tbody>
          <tr><td colspan="4" style="${secStyle}">Requirement</td></tr>
          <tr>
            <td style="${cellStyle}font-weight:700;">Month</td>
            <td style="${cellStyle}font-weight:700;">${escHtml(m0.label)}</td>
            <td style="${cellStyle}font-weight:700;">${escHtml(m1.label)}</td>
            <td style="${cellStyle}font-weight:700;">${escHtml(m2.label)}</td>
          </tr>
          <tr>
            <td style="${cellStyle}font-weight:700;">No Of Days</td>
            ${nCell(m0.wd, true)}${nCell(m1.wd, true)}${nCell(m2.wd, true)}
          </tr>
          ${res.mfRows.map((r) => `<tr><td style="${cellStyle}">${escHtml(r.mf)}</td>${nCell(r.req[0])}${nCell(r.req[1])}${nCell(r.req[2])}</tr>`).join('')}
          <tr><td style="${cellStyle}">DPS</td>${nCell(res.dpsTot.req[0])}${nCell(res.dpsTot.req[1])}${nCell(res.dpsTot.req[2])}</tr>
          <tr><td colspan="4" style="${secStyle}">Available</td></tr>
          ${res.mfRows.map((r) => `<tr><td style="${cellStyle}">${escHtml(r.mf)}</td>${nCell(r.avail[0])}${nCell(r.avail[1])}${nCell(r.avail[2])}</tr>`).join('')}
          <tr><td style="${cellStyle}">DPS</td>${nCell(res.dpsTot.avail[0])}${nCell(res.dpsTot.avail[1])}${nCell(res.dpsTot.avail[2])}</tr>
          <tr><td colspan="4" style="${secStyle}">Delta</td></tr>
          ${res.mfRows.map((r) => `<tr><td style="${cellStyle}">${escHtml(r.mf)}</td>${dCell(r.delta[0])}${dCell(r.delta[1])}${dCell(r.delta[2])}</tr>`).join('')}
          <tr><td style="${cellStyle}">&nbsp;</td><td style="${cellStyle}">&nbsp;</td><td style="${cellStyle}">&nbsp;</td><td style="${cellStyle}">&nbsp;</td></tr>
          <tr><td style="${cellStyle}">DPS</td>${dCell(res.dpsTot.delta[0])}${dCell(res.dpsTot.delta[1])}${dCell(res.dpsTot.delta[2])}</tr>
        </tbody>
      </table>
    `;
  }

  function downloadMPCalcFinalExcel() {
    const built = buildMPCalcData();
    if (!built) {
      showV43Toast('Load Routing Master (and Demand/Employee files) first.', true);
      return;
    }
    downloadFinalReportStyledExcel(built.engineRes);
  }

  function downloadMPCalcFinalPNG() {
    const built = buildMPCalcData();
    if (!built) {
      showV43Toast('Load Routing Master (and Demand/Employee files) first.', true);
      return;
    }
    downloadFinalReportPNG(built.engineRes);
  }

  function downloadMPCalcFullXLSX() {
    const built = buildMPCalcData();
    if (!built) {
      showV43Toast('Load Routing Master (and Demand/Employee files) first.', true);
      return;
    }
    downloadFullManpowerXLSX(built.engineRes, loadARFSignatories());
  }

  function renderMPCalcTab() {
    const tbSum = document.getElementById('tb-mpc-summary');
    if (!tbSum) return;
    const DATA = getData();
    const STATE = getState();
    const built = buildMPCalcData();
    const setTxt = (id: string, txt: string) => { const el = document.getElementById(id); if (el) el.textContent = txt; };

    updateLocalOverrideBanner();
    hydrateARFSignatories();

    if (!built) {
      const miss = (DATA?.mp_calc?.missing_files || ['Manpower_Routing_Master.xlsx', 'Line_Capacity_Policy.xlsx']).join(', ');
      const emptyBanner = `Upload <strong>${escHtml(miss)}</strong> in <strong>Data Entry &amp; Uploads</strong> (U22 &amp; U23) — or use the <strong>Upload Period Files</strong> bar above — to activate Automated 3-Month Manpower Calculation &amp; O.T. ARF.`;
      const errHtml = DATA?.mp_calc?.error ? `<div style="margin-top:6px;color:var(--red);font-size:10.5px;">${escHtml(DATA.mp_calc.error)}</div>` : '';
      tbSum.innerHTML = `<tr><td colspan="15" class="center" style="padding:24px;color:var(--text-muted);font-weight:700;">${emptyBanner}${errHtml}</td></tr>`;
      const frWrap = document.getElementById('mpc-final-report-table-wrap');
      if (frWrap) {
        frWrap.innerHTML = `<div style="padding:18px;text-align:center;color:#475569;font-size:11.5px;border:1px dashed #94a3b8;border-radius:4px;">Upload Routing Master to generate the Next 3 Months Manpower Planning table.</div>`;
      }
      const setEmpty = (id: string, cols: number, msg: string) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = `<tr><td colspan="${cols}" class="center" style="padding:22px;color:var(--text-muted);font-weight:700;">${msg}</td></tr>`;
      };
      const clearEl = (id: string) => { const el = document.getElementById(id); if (el) el.innerHTML = ''; };
      setEmpty('tb-mpc-util', 10, `Line Utilization (15 Lines) — ${emptyBanner}`);
      setEmpty('tb-mpc-parts', 14, `Part FST &amp; Routing Drill-Down — ${emptyBanner}`);
      setEmpty('tb-mpc-skill', 12, `Shopfloor Skill-Mix &amp; Tenure Gap Analysis — ${emptyBanner}`);
      setEmpty('tb-arf-3mo', 6, `3-Month Manpower Plan Snapshot — ${emptyBanner}`);
      ['tf-mpc-summary', 'tf-mpc-util', 'tf-mpc-parts', 'tf-mpc-skill', 'tf-arf-3mo'].forEach(clearEl);
      setTxt('mpc-src-emp-badge', `✓ Avail HC: Employee_Master.xlsx (0 HC)`);
      setTxt('mpc-pt-cnt-pill', '0 Parts');
      setTxt('arf-sub-hdr', `KSPG Automotive India Private Limited • Upload Period Files to compute O.T. ARF • Report Date: ${fmtDRDateDMY(STATE.selectedDate || '')}`);
      return;
    }

    const { engineRes, months, wds, shHrs, unmapped, availEmpCount, empFileLabel, demFileLabel } = built;
    const { mfRows, dpsTot, lineRows, evalParts, arf, m0OT } = engineRes;
    const m0L = months[0]?.label || 'M0', m1L = months[1]?.label || 'M1', m2L = months[2]?.label || 'M2';

    // Update single-source status badges
    setTxt('mpc-src-dem-badge', `✓ Demand: ${demFileLabel} (Single Source)`);
    const empBadge = document.getElementById('mpc-src-emp-badge');
    if (empBadge) {
      empBadge.textContent = `✓ Avail HC: ${empFileLabel} (${availEmpCount} HC)`;
      empBadge.className = `pill ${availEmpCount > 0 ? 'green' : 'red'}`;
    }

    // Render exact attached Final Report table
    const frWrap = document.getElementById('mpc-final-report-table-wrap');
    if (frWrap) frWrap.innerHTML = renderFinalReportTableHTML(engineRes);

    // Single-source MF & Line scope comes directly from top global bar
    const activeMf = String(STATE.mf || 'ALL');
    const activeLn = String(STATE.line || 'ALL');
    setTxt('mpc-pt-scope-pill', `Scope: ${activeMf === 'ALL' ? 'All MF' : activeMf} / ${activeLn === 'ALL' ? 'All Lines' : activeLn}`);

    setTxt('lbl-mpc-wd0', m0L); setTxt('lbl-mpc-wd1', m1L); setTxt('lbl-mpc-wd2', m2L);
    setTxt('mpc-hdr-title', `Automated 3-Month Manpower Calculation (${m0L} / ${m1L} / ${m2L}), Line Utilization & O.T. ARF`);
    setTxt('th-mpc-m0-hrs', `${m0L} Man-Hrs`);
    setTxt('th-mpc-m0-req', `${m0L} Req HC`);
    setTxt('th-mpc-m1-req', `${m1L} Req HC`);
    setTxt('th-mpc-m2-req', `${m2L} Req HC`);
    setTxt('th-ut-m0-h', `${m0L} Net Hrs`);
    setTxt('th-ut-m0-s', `${m0L} Shifts`);
    setTxt('th-ut-m0-u', `${m0L} Util % (${wds[0] * 3}s)`);
    setTxt('th-ut-m1-u', `${m1L} Util % (${wds[1] * 3}s)`);
    setTxt('th-ut-m2-u', `${m2L} Util % (${wds[2] * 3}s)`);
    setTxt('th-pt-d0', `${m0L} Qty`); setTxt('th-pt-d1', `${m1L} Qty`); setTxt('th-pt-d2', `${m2L} Qty`);
    setTxt('th-pt-h0', `${m0L} Hrs`); setTxt('th-pt-h1', `${m1L} Hrs`); setTxt('th-pt-h2', `${m2L} Hrs`);
    setTxt('th-arf-m0', `${m0L} Req`); setTxt('th-arf-m1', `${m1L} Req`); setTxt('th-arf-m2', `${m2L} Req`);

    // 6 Executive KPI Cards — Strict Zero-Decimal HC & Hours
    setTxt('mpc-kpi-m0-lbl', `${m0L} Required HC (DPS)`);
    setTxt('mpc-kpi-m0-hrs', `${intFmt(dpsTot.hrs[0])} Hrs`);
    setTxt('mpc-kpi-m0-req', `${intVal(dpsTot.req[0])} HC`);
    setTxt('mpc-kpi-m0-split', `Dir: ${intVal(dpsTot.dir[0])} • TL: ${intVal(dpsTot.tl[0])} • Abs: ${intVal(dpsTot.abs[0])} • IE/QA: ${intVal(dpsTot.ieqa[0])}`);

    const d0 = intDelta(dpsTot.delta[0]);
    const dCard = document.getElementById('mpc-kpi-card-delta');
    if (dCard) dCard.style.borderLeftColor = d0 < 0 ? '#9b2c2c' : '#2f855a'; // design-guard-allow
    const dPill = document.getElementById('mpc-kpi-delta-pill');
    if (dPill) { dPill.textContent = d0 < 0 ? 'Shortage' : 'Surplus'; dPill.className = `pill ${d0 < 0 ? 'red' : 'green'}`; }
    const dEl = document.getElementById('mpc-kpi-delta-val');
    if (dEl) { dEl.textContent = `${d0 >= 0 ? '+' : ''}${d0} HC`; dEl.style.color = d0 < 0 ? 'var(--red)' : 'var(--green)'; }
    setTxt('mpc-kpi-avail-sub', `Available: ${intVal(dpsTot.avail[0])} HC`);
    setTxt('mpc-kpi-pct-gap', `${dpsTot.req[0] > 0 ? Math.round((d0 / dpsTot.req[0]) * 100) : 0}%`);

    const peakIdx = dpsTot.req[2] >= dpsTot.req[1] && dpsTot.req[2] >= dpsTot.req[0] ? 2 : dpsTot.req[1] >= dpsTot.req[0] ? 1 : 0;
    setTxt('mpc-kpi-peak-mo', months[peakIdx]?.label || 'Peak');
    setTxt('mpc-kpi-peak-val', `${intVal(dpsTot.req[peakIdx])} HC`);
    setTxt('mpc-kpi-traj', `${intVal(dpsTot.req[0])} → ${intVal(dpsTot.req[1])} → ${intVal(dpsTot.req[2])}`);

    const topLine = lineRows[0];
    const bottleCnt = lineRows.filter((l) => l.utilPct[0] >= 85).length;
    setTxt('mpc-kpi-util-alert', `${bottleCnt} >85%`);
    setTxt('mpc-kpi-util-val', topLine ? `${Math.ceil(topLine.utilPct[0])}%` : '--');
    setTxt('mpc-kpi-util-line', topLine ? `${topLine.line} (${topLine.mf})` : '--');

    setTxt('mpc-kpi-ot-lbl', `Est. O.T. ARF Cost (${m0L})`);
    setTxt('mpc-kpi-ot-hrs', `${intFmt(m0OT.otHrs)} OT Hrs`);
    setTxt('mpc-kpi-ot-cost', `₹${intFmt(m0OT.totCostINR)}`);

    setTxt('mpc-kpi-unmap-pill', `${unmapped.length} Unmapped`);
    setTxt('mpc-kpi-sales-val', fmtVal(dpsTot.sales[0]));
    const hrsPerMinr = dpsTot.sales[0] > 0 ? Math.ceil(dpsTot.hrs[0] / (dpsTot.sales[0] / 1e6)) : 0;
    setTxt('mpc-kpi-prod-hrs', `${hrsPerMinr} Hrs/mINR`);

    // Headcount Build-Up Breakdown Table (strict integers)
    const fmtD = (v: number) => `<span style="color:${v < 0 ? 'var(--red)' : 'var(--green)'};font-weight:900">${v >= 0 ? '+' : ''}${intDelta(v)}</span>`;
    tbSum.innerHTML = mfRows.map((r) => {
      const hrsM = r.sales[0] > 0 ? String(Math.ceil(r.hrs[0] / (r.sales[0] / 1e6))) : '--';
      return `
        <tr class="dr-mf-row" style="cursor:pointer" onclick="drillMPCToMF('${escHtml(r.mf).replace(/'/g, '&#39;')}')">
          <td><span class="dr-mf-pill ${drMFPillClass(r.mf)}">${escHtml(r.mf)}</span></td>
          <td class="num">${intFmt(r.hrs[0])}</td>
          <td class="num">${intVal(r.dir[0])}</td>
          <td class="num">${intVal(r.tl[0])}</td>
          <td class="num">${intVal(r.abs[0])}</td>
          <td class="num">${intVal(r.ieqa[0])}</td>
          <td class="num" style="font-weight:900;color:var(--blue)">${intVal(r.req[0])}</td>
          <td class="num" style="font-weight:800;color:var(--cyan)">${intVal(r.req[1])}</td>
          <td class="num" style="font-weight:800;color:var(--green)">${intVal(r.req[2])}</td>
          <td class="num" style="font-weight:800">${intVal(r.avail[0])}</td>
          <td class="num">${fmtD(r.delta[0])}</td>
          <td class="num">${fmtD(r.delta[1])}</td>
          <td class="num">${fmtD(r.delta[2])}</td>
          <td class="num">${r.mf === 'Machining' ? '--' : fmtVal(r.sales[0])}</td>
          <td class="num">${hrsM}</td>
        </tr>
      `;
    }).join('');

    const tfSum = document.getElementById('tf-mpc-summary');
    if (tfSum) {
      const fmtTD = (v: number) => `<span style="color:${v < 0 ? 'var(--red)' : 'var(--green)'}">${v >= 0 ? '+' : ''}${intDelta(v)}</span>`;
      tfSum.innerHTML = `
        <tr>
          <td>DPS TOTAL</td>
          <td class="num">${intFmt(dpsTot.hrs[0])}</td>
          <td class="num">${intVal(dpsTot.dir[0])}</td>
          <td class="num">${intVal(dpsTot.tl[0])}</td>
          <td class="num">${intVal(dpsTot.abs[0])}</td>
          <td class="num">${intVal(dpsTot.ieqa[0])}</td>
          <td class="num" style="color:var(--blue)">${intVal(dpsTot.req[0])}</td>
          <td class="num" style="color:var(--cyan)">${intVal(dpsTot.req[1])}</td>
          <td class="num" style="color:var(--green)">${intVal(dpsTot.req[2])}</td>
          <td class="num">${intVal(dpsTot.avail[0])}</td>
          <td class="num">${fmtTD(dpsTot.delta[0])}</td>
          <td class="num">${fmtTD(dpsTot.delta[1])}</td>
          <td class="num">${fmtTD(dpsTot.delta[2])}</td>
          <td class="num">${fmtVal(dpsTot.sales[0])}</td>
          <td class="num">${hrsPerMinr}</td>
        </tr>
      `;
    }

    // Line Utilization Heatmap (strict integer Hours & Shifts)
    const tbUt = document.getElementById('tb-mpc-util');
    if (tbUt) {
      const expLines = Array.isArray(STATE.mpcExpandedLines) ? STATE.mpcExpandedLines : [];
      const mkBar = (pct: number) => {
        const w = Math.max(0, Math.min(100, pct));
        const cls = pct >= 95 ? 'util-crit' : pct >= 85 ? 'util-warn' : 'util-ok';
        const col = pct >= 95 ? 'var(--red)' : pct >= 85 ? 'var(--amber)' : 'var(--green)';
        return `<div class="util-bar-cell"><div class="util-bar-track"><div class="util-bar-fill ${cls}" style="width:${w}%"></div></div><span style="min-width:44px;text-align:right;font-weight:900;color:${col}">${Math.ceil(pct)}%</span></div>`;
      };
      const utHtml: string[] = [];
      lineRows.forEach((l) => {
        const isOpen = expLines.includes(l.line);
        const peakU = Math.max(l.utilPct[0], l.utilPct[1], l.utilPct[2]);
        const stBadge = peakU >= 95
          ? `<span class="inv-tier-pill inv-P1">Bottleneck (&gt;95%)</span>`
          : peakU >= 85
            ? `<span class="inv-tier-pill inv-P3">High Load (85–95%)</span>`
            : `<span class="inv-tier-pill inv-OK">Healthy</span>`;
        const safeLineAttr = escHtml(l.line).replace(/'/g, '&#39;');
        utHtml.push(`
          <tr class="dr-mf-row ${isOpen ? 'dr-expanded-row' : ''}" style="cursor:pointer" onclick="toggleMPCLineDrill('${safeLineAttr}')">
            <td><span class="dr-mf-pill ${drMFPillClass(l.mf)}" style="font-size:9.5px;padding:1px 6px;">${escHtml(l.mf)}</span></td>
            <td style="font-weight:800;color:var(--blue)"><span class="dr-toggle-icon">${isOpen ? '▾' : '▸'}</span>${escHtml(l.line)} <span style="font-size:9.5px;color:var(--text-muted)">(${l.parts.length})</span></td>
            <td class="num">${l.lossFactor.toFixed(2)}×</td>
            <td class="num">${intFmt(l.netHrs[0])}</td>
            <td class="num" style="font-weight:800">${intVal(l.shiftsReq[0])}</td>
            <td class="num">${intVal(l.shiftsPerDayReq[0])} / ${intVal(l.shiftsPerDay)}</td>
            <td>${mkBar(l.utilPct[0])}</td>
            <td>${mkBar(l.utilPct[1])}</td>
            <td>${mkBar(l.utilPct[2])}</td>
            <td class="center">${stBadge}</td>
          </tr>
        `);
        if (isOpen) {
          const pRows = !l.parts.length
            ? `<tr><td colspan="8" class="center" style="padding:8px;color:var(--text-muted)">No active demand assigned to ${escHtml(l.line)}.</td></tr>`
            : l.parts.map((pt) => `
                <tr>
                  <td style="font-weight:800;color:var(--blue)">${escHtml(pt.part)}</td>
                  <td>${escHtml(pt.desc)}</td>
                  <td class="num">${pt.ct.toFixed(2)} min</td>
                  <td class="num">${intFmt(pt.d0)}</td>
                  <td class="num">${intFmt(pt.d1)}</td>
                  <td class="num">${intFmt(pt.d2)}</td>
                  <td class="num" style="font-weight:800">${intFmt(pt.lh0)} hrs</td>
                  <td class="num">${pt.lh0 > 0 ? Math.ceil((pt.lh0 / l.netHrsShift) * l.lossFactor) : 0} shifts</td>
                </tr>
              `).join('');
          utHtml.push(`
            <tr class="dr-drill-wrap"><td colspan="10"><div class="dr-drill-inner" style="border-left-color:#2c4a6e;">
              <div class="dr-drill-sec-hdr" style="color:var(--text-main);"><span>⚡ ${escHtml(l.line)} (${escHtml(l.mf)}) — Part Load Breakdown (Net Shift = ${l.netHrsShift}h, Loss = ${l.lossFactor}×)</span></div>
              <table class="data-grid">
                <thead><tr><th>Part Number</th><th>Description</th><th class="num">Line CT</th><th class="num">${escHtml(m0L)} Qty</th><th class="num">${escHtml(m1L)} Qty</th><th class="num">${escHtml(m2L)} Qty</th><th class="num">${escHtml(m0L)} Net Hrs</th><th class="num">${escHtml(m0L)} Shifts Req</th></tr></thead>
                <tbody>${pRows}</tbody>
              </table>
            </div></td></tr>
          `);
        }
      });
      tbUt.innerHTML = utHtml.join('');
    }

    // Part FST & Routing Drill-Down (strict integer Hours & Eq HC)
    const tbPt = document.getElementById('tb-mpc-parts');
    const tfPt = document.getElementById('tf-mpc-parts');
    if (tbPt && tfPt) {
      const fMf = String(STATE.mf || 'ALL');
      const fLn = String(STATE.line || 'ALL');
      const actOnly = (document.getElementById('chk-mpc-active') as HTMLInputElement | null)?.checked ?? true;
      const q = ((document.getElementById('inp-mpc-search') as HTMLInputElement | null)?.value || '').trim().toLowerCase();

      const filt = evalParts.filter((p) => {
        if (fMf !== 'ALL' && p.mf.toLowerCase() !== fMf.toLowerCase()) return false;
        if (fLn !== 'ALL' && p.l1 !== fLn && p.l2 !== fLn && p.l3 !== fLn) return false;
        if (actOnly && p.d0 <= 0 && p.d1 <= 0 && p.d2 <= 0) return false;
        if (q) {
          const hay = `${p.mf} ${p.part} ${p.desc} ${p.linesStr} ${p.stages} ${p.customer}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }).sort((a, b) => b.h0 - a.h0 || b.h1 - a.h1);

      setTxt('mpc-pt-cnt-pill', `${filt.length} Parts`);
      let sD0 = 0, sD1 = 0, sD2 = 0, sH0 = 0, sH1 = 0, sH2 = 0, sEq = 0;
      tbPt.innerHTML = filt.map((p) => {
        sD0 += p.d0; sD1 += p.d1; sD2 += p.d2; sH0 += p.h0; sH1 += p.h1; sH2 += p.h2; sEq += p.eqHC0;
        return `
          <tr>
            <td><span class="dr-mf-pill ${drMFPillClass(p.mf)}" style="font-size:9.5px;padding:1px 5px;">${escHtml(p.mf)}</span></td>
            <td style="font-weight:800;color:var(--blue);white-space:nowrap">${escHtml(p.part)}</td>
            <td style="max-width:170px;white-space:normal;">${escHtml(p.desc)}</td>
            <td style="font-weight:700;white-space:nowrap">${escHtml(p.linesStr)}</td>
            <td style="font-size:9.5px;color:var(--text-muted);max-width:240px;white-space:normal;">${escHtml(p.stages)}</td>
            <td class="num" style="font-weight:800">${p.fst.toFixed(2)}</td>
            <td class="num">${Math.round(p.o0)}%</td>
            <td class="num">${intFmt(p.d0)}</td>
            <td class="num">${intFmt(p.d1)}</td>
            <td class="num">${intFmt(p.d2)}</td>
            <td class="num" style="font-weight:800;color:var(--blue)">${intFmt(p.h0)}</td>
            <td class="num">${intFmt(p.h1)}</td>
            <td class="num">${intFmt(p.h2)}</td>
            <td class="num" style="font-weight:800;color:var(--cyan)">${intVal(p.eqHC0)}</td>
          </tr>
        `;
      }).join('');
      tfPt.innerHTML = `
        <tr>
          <td colspan="7">FILTERED TOTAL (${filt.length} Parts)</td>
          <td class="num">${intFmt(sD0)}</td><td class="num">${intFmt(sD1)}</td><td class="num">${intFmt(sD2)}</td>
          <td class="num">${intFmt(sH0)}</td><td class="num">${intFmt(sH1)}</td><td class="num">${intFmt(sH2)}</td>
          <td class="num">${intVal(sEq)}</td>
        </tr>
      `;

      const unBox = document.getElementById('mpc-unmapped-box');
      const tbUn = document.getElementById('tb-mpc-unmapped');
      if (unBox && tbUn) {
        unBox.style.display = unmapped.length > 0 ? 'block' : 'none';
        setTxt('mpc-unmapped-title', `⚠ ${unmapped.length} Unmapped Demand Part(s) — Present in Demand.xlsx with Plan > 0, Missing in Manpower_Routing_Master.xlsx`);
        tbUn.innerHTML = unmapped.map((u) => `
          <tr>
            <td style="font-weight:800">${escHtml(u.mf)}</td>
            <td>${escHtml(u.line || '--')}</td>
            <td style="font-weight:800;color:var(--blue)">${escHtml(u.part)}</td>
            <td>${escHtml(u.desc)}</td>
            <td class="num" style="font-weight:800">${intFmt(u.demand_m0)}</td>
            <td class="num">${fmtVal(u.sales_val)}</td>
          </tr>
        `).join('');
      }
    }

    // Skill-Mix Matrix & O.T. ARF (strict integer HC & OT Hours)
    const tbSk = document.getElementById('tb-mpc-skill');
    const tfSk = document.getElementById('tf-mpc-skill');
    if (tbSk && tfSk) {
      let tReq = 0, tRos = 0, tAR = 0, tAA = 0, tBR = 0, tBA = 0, tCR = 0, tCA = 0;
      tbSk.innerHTML = mfRows.map((r) => {
        const p = r.policy;
        const req = intVal(r.req[0]);
        const aReq = Math.ceil(req * (p.skATgt / 100.0));
        const bReq = Math.ceil(req * (p.skBTgt / 100.0));
        const cReq = Math.ceil(req * (p.skCTgt / 100.0));
        const aAct = r.skill.a, bAct = r.skill.b, cAct = r.skill.c, ros = r.skill.total;
        const aGap = aAct - aReq, bGap = bAct - bReq;
        const expPct = ros > 0 ? Math.round(((aAct + bAct) / ros) * 100.0) : 0;
        const tgtExp = Math.round(p.skATgt + p.skBTgt);
        tReq += req; tRos += ros; tAR += aReq; tAA += aAct; tBR += bReq; tBA += bAct; tCR += cReq; tCA += cAct;
        return `
          <tr>
            <td><span class="dr-mf-pill ${drMFPillClass(r.mf)}" style="font-size:9.5px;padding:1px 6px;">${escHtml(r.mf)}</span></td>
            <td class="num" style="font-weight:800">${req}</td>
            <td class="num" style="font-weight:800">${ros}</td>
            <td class="num">${aReq}</td>
            <td class="num" style="font-weight:800">${aAct}</td>
            <td class="num" style="color:${aGap < 0 ? 'var(--red)' : 'var(--green)'};font-weight:800">${aGap >= 0 ? '+' : ''}${aGap}</td>
            <td class="num">${bReq}</td>
            <td class="num" style="font-weight:800">${bAct}</td>
            <td class="num" style="color:${bGap < 0 ? 'var(--red)' : 'var(--green)'};font-weight:800">${bGap >= 0 ? '+' : ''}${bGap}</td>
            <td class="num">${cReq}</td>
            <td class="num">${cAct}</td>
            <td class="num"><span class="inv-tier-pill ${expPct < tgtExp - 10 ? 'inv-P1' : expPct < tgtExp ? 'inv-P3' : 'inv-OK'}">${expPct}% (Tgt ${tgtExp}%)</span></td>
          </tr>
        `;
      }).join('');
      const totExpPct = tRos > 0 ? Math.round(((tAA + tBA) / tRos) * 100.0) : 0;
      tfSk.innerHTML = `
        <tr>
          <td>DPS TOTAL</td>
          <td class="num">${tReq}</td><td class="num">${tRos}</td>
          <td class="num">${tAR}</td><td class="num">${tAA}</td><td class="num">${tAA - tAR >= 0 ? '+' : ''}${tAA - tAR}</td>
          <td class="num">${tBR}</td><td class="num">${tBA}</td><td class="num">${tBA - tBR >= 0 ? '+' : ''}${tBA - tBR}</td>
          <td class="num">${tCR}</td><td class="num">${tCA}</td>
          <td class="num">${totExpPct}%</td>
        </tr>
      `;
    }

    setTxt('arf-sub-hdr', `KSPG Automotive India Private Limited • Horizon: ${arf.label} (${arf.wd} Working Days) • Report Date: ${fmtDRDateDMY(STATE.selectedDate || '')}`);
    setTxt('arf-delta-hc', `${arf.deltaHC >= 0 ? '+' : ''}${arf.deltaHC} HC (${arf.shortageHC > 0 ? arf.shortageHC + ' Nos Shortage' : 'No Shortage'})`);
    setTxt('arf-wd', String(arf.wd));
    setTxt('arf-shrs', shHrs.toFixed(1));
    setTxt('arf-tot-hrs', `${intFmt(arf.otHrs)} Hrs`);
    setTxt('arf-perm-cost', `${intFmt(arf.permHrs)} hrs  |  ₹${intFmt(arf.permCostINR)}`);
    setTxt('arf-temp-cost', `${intFmt(arf.tempHrs)} hrs  |  ₹${intFmt(arf.tempCostINR)}`);
    setTxt('arf-tot-cost', `₹${intFmt(arf.totCostINR)}`);

    const tbArf = document.getElementById('tb-arf-3mo');
    const tfArf = document.getElementById('tf-arf-3mo');
    if (tbArf && tfArf) {
      tbArf.innerHTML = mfRows.map((r) => {
        const dd = intDelta(r.delta[arf.horizonIdx]);
        const dStyle = dd < 0
          ? 'background:#FFC7CE;color:#9C0006;font-weight:900;'
          : 'background:#FFFFFF;color:#000000;font-weight:700;';
        return `
          <tr>
            <td style="font-weight:800">${escHtml(r.mf)}</td>
            <td class="num">${intVal(r.req[0])}</td>
            <td class="num">${intVal(r.req[1])}</td>
            <td class="num">${intVal(r.req[2])}</td>
            <td class="num" style="font-weight:700">${intVal(r.avail[0])}</td>
            <td class="num" style="${dStyle}">${dd >= 0 ? '+' : ''}${dd}</td>
          </tr>
        `;
      }).join('');
      const totDStyle = arf.deltaHC < 0
        ? 'background:#FFC7CE;color:#9C0006;font-weight:900;'
        : 'background:#FFFFFF;color:#000000;font-weight:900;';
      tfArf.innerHTML = `
        <tr>
          <td>DPS TOTAL</td>
          <td class="num">${intVal(dpsTot.req[0])}</td>
          <td class="num">${intVal(dpsTot.req[1])}</td>
          <td class="num">${intVal(dpsTot.req[2])}</td>
          <td class="num">${intVal(dpsTot.avail[0])}</td>
          <td class="num" style="${totDStyle}">${arf.deltaHC >= 0 ? '+' : ''}${arf.deltaHC}</td>
        </tr>
      `;
    }
  }

  // Iframe-safe print flow (avoids window.open which is blocked inside embedded previews)
  function printOTARF() {
    document.body.classList.add('printing-arf-sheet');
    const cleanup = () => {
      document.body.classList.remove('printing-arf-sheet');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.setTimeout(() => {
      try {
        window.print();
      } catch {
        showV43Toast('Use your browser print shortcut (Ctrl/Cmd+P) to print the O.T. ARF sheet.', true);
      }
      window.setTimeout(cleanup, 1200);
    }, 60);
  }

  function exportMPCalcSummaryCSV() {
    const built = buildMPCalcData();
    if (!built) return;
    const { engineRes } = built;
    const m0 = engineRes.months[0]?.label || 'M0', m1 = engineRes.months[1]?.label || 'M1', m2 = engineRes.months[2]?.label || 'M2';
    const rows: any[][] = [['Mini Factory', `${m0} Man-Hrs`, 'Direct HC', 'TL', 'Abs Buffer', 'IE+QA', `${m0} Req HC`, `${m1} Req HC`, `${m2} Req HC`, 'Available HC', `${m0} Delta`, `${m1} Delta`, `${m2} Delta`, `${m0} Sales Plan`]];
    engineRes.mfRows.forEach((r) => {
      rows.push([r.mf, intVal(r.hrs[0]), intVal(r.dir[0]), intVal(r.tl[0]), intVal(r.abs[0]), intVal(r.ieqa[0]), intVal(r.req[0]), intVal(r.req[1]), intVal(r.req[2]), intVal(r.avail[0]), intDelta(r.delta[0]), intDelta(r.delta[1]), intDelta(r.delta[2]), Math.round(r.sales[0])]);
    });
    downloadCsvRows(rows, `Manpower_Calculation_Summary_${m0}_${m1}_${m2}.csv`);
  }

  function exportMPCalcPartsCSV() {
    const built = buildMPCalcData();
    if (!built) return;
    const { engineRes } = built;
    const m0 = engineRes.months[0]?.label || 'M0', m1 = engineRes.months[1]?.label || 'M1', m2 = engineRes.months[2]?.label || 'M2';
    const rows: any[][] = [['MF', 'Part Number', 'Description', 'Lines', 'Stage Breakdown', 'Total FST (min)', 'Eff OEE %', `${m0} Qty`, `${m1} Qty`, `${m2} Qty`, `${m0} Man-Hrs`, `${m1} Man-Hrs`, `${m2} Man-Hrs`, `${m0} Eq HC`]];
    engineRes.evalParts.forEach((p) => {
      rows.push([p.mf, p.part, p.desc, p.linesStr, p.stages, p.fst, Math.round(p.o0), intVal(p.d0), intVal(p.d1), intVal(p.d2), intVal(p.h0), intVal(p.h1), intVal(p.h2), intVal(p.eqHC0)]);
    });
    downloadCsvRows(rows, `Manpower_Part_FST_Routing_${m0}.csv`);
  }

  function exportOTARFCSV() {
    const built = buildMPCalcData();
    if (!built) return;
    const a = built.engineRes.arf;
    downloadCsvRows([
      ['Field', 'Value'],
      ['Horizon', a.label],
      ['Working Days', a.wd],
      ['Manpower Delta HC', a.deltaHC],
      ['Total OT Hours Required', a.otHrs],
      ['Permanent OT Hours', a.permHrs],
      ['Permanent OT Cost (INR)', a.permCostINR],
      ['Trainee/Contract OT Hours', a.tempHrs],
      ['Trainee/Contract OT Cost (INR)', a.tempCostINR],
      ['Total OT Cost (INR)', a.totCostINR],
      ['', ''],
      ['Approval Signatories', 'Name'],
      ...loadARFSignatories().map((s) => [s.role, s.name]),
    ], `OT_ARF_${a.label}.csv`);
  }

  function downloadMPCalcPPTX() {
    const built = buildMPCalcData();
    if (!built) return;
    const { engineRes, wds, shHrs } = built;
    const { months, mfRows, dpsTot, lineRows, arf, m0OT } = engineRes;
    const m0L = months[0]?.label || 'M0', m1L = months[1]?.label || 'M1', m2L = months[2]?.label || 'M2';
    const dmy = fmtDRDateDMY(getState().selectedDate || getData()?.meta?.default_ref_date || '');

    const c1 = document.createElement('canvas');
    const W1 = 1780, H1 = 630;
    c1.width = W1 * 2; c1.height = H1 * 2;
    const ctx1 = c1.getContext('2d');
    if (!ctx1) return;
    ctx1.scale(2, 2);
    ctx1.fillStyle = '#f1f5f9'; ctx1.fillRect(0, 0, W1, H1); // design-guard-allow
    const kw = (W1 - 48) / 4;
    const kpis = [
      { lbl: `${m0L.toUpperCase()} REQUIRED HC (DPS)`, main: `${intVal(dpsTot.req[0])} HC`, sub: `Man-Hrs: ${intFmt(dpsTot.hrs[0])}  |  WD: ${wds[0]}`, col: '#2c5282' }, // design-guard-allow
      { lbl: 'AVAILABLE vs REQUIRED', main: `${dpsTot.delta[0] >= 0 ? '+' : ''}${intDelta(dpsTot.delta[0])} HC`, sub: `Available: ${intVal(dpsTot.avail[0])} HC`, col: dpsTot.delta[0] < 0 ? '#9b2c2c' : '#065f46' }, // design-guard-allow
      { lbl: '3-MONTH PEAK REQUIREMENT', main: `${Math.max(...dpsTot.req.map(intVal))} HC`, sub: `${m0L}: ${intVal(dpsTot.req[0])} → ${m1L}: ${intVal(dpsTot.req[1])} → ${m2L}: ${intVal(dpsTot.req[2])}`, col: '#3d8b7d' }, // design-guard-allow
      { lbl: `EST. O.T. ARF COST (${m0L.toUpperCase()})`, main: `₹${intFmt(m0OT.totCostINR)}`, sub: `OT Hours: ${intFmt(m0OT.otHrs)} Hrs`, col: '#6d597a' }, // design-guard-allow
    ];
    kpis.forEach((k, idx) => {
      const kx = idx * (kw + 16);
      ctx1.fillStyle = '#ffffff'; ctx1.fillRect(kx, 0, kw, 96); // design-guard-allow
      ctx1.strokeStyle = '#cbd5e1'; ctx1.strokeRect(kx, 0, kw, 96); // design-guard-allow
      ctx1.fillStyle = k.col; ctx1.fillRect(kx, 0, 6, 96);
      ctx1.fillStyle = '#475569'; ctx1.font = 'bold 12px Segoe UI, Arial, sans-serif'; // design-guard-allow
      ctx1.fillText(k.lbl, kx + 16, 25);
      ctx1.fillStyle = '#0f172a'; ctx1.font = 'bold 24px Segoe UI, Arial, sans-serif'; // design-guard-allow
      ctx1.fillText(k.main, kx + 16, 58);
      ctx1.fillStyle = '#475569'; ctx1.font = 'bold 12px Segoe UI, Arial, sans-serif'; // design-guard-allow
      ctx1.fillText(k.sub, kx + 16, 82);
    });
    const ty = 114;
    ctx1.fillStyle = '#ffffff'; ctx1.fillRect(0, ty, W1, 380); // design-guard-allow
    ctx1.strokeStyle = '#cbd5e1'; ctx1.strokeRect(0, ty, W1, 380); // design-guard-allow
    ctx1.fillStyle = '#2c4a6e'; ctx1.fillRect(0, ty, W1, 40); // design-guard-allow
    ctx1.fillStyle = '#ffffff'; ctx1.font = 'bold 15px Segoe UI, Arial, sans-serif'; // design-guard-allow
    ctx1.fillText(`3-MONTH MANPOWER REQUIREMENT vs AVAILABLE HEADCOUNT (${m0L} / ${m1L} / ${m2L}) — STRICT ROUNDUP`, 16, ty + 26);
    const cols: Array<{ lbl: string; x: number; align: CanvasTextAlign }> = [
      { lbl: 'Mini Factory', x: 18, align: 'left' }, { lbl: `${m0L} Man-Hrs`, x: 300, align: 'right' },
      { lbl: 'Direct HC', x: 430, align: 'right' }, { lbl: 'TL + Abs + IE', x: 590, align: 'right' },
      { lbl: `${m0L} Req`, x: 760, align: 'right' }, { lbl: `${m1L} Req`, x: 920, align: 'right' },
      { lbl: `${m2L} Req`, x: 1080, align: 'right' }, { lbl: 'Available', x: 1240, align: 'right' },
      { lbl: `${m0L} Delta`, x: 1410, align: 'right' }, { lbl: `${m1L} Delta`, x: 1580, align: 'right' },
      { lbl: `${m2L} Delta`, x: 1750, align: 'right' },
    ];
    ctx1.fillStyle = '#e2e8f0'; ctx1.fillRect(0, ty + 40, W1, 36); // design-guard-allow
    ctx1.fillStyle = '#0f172a'; ctx1.font = 'bold 13.5px Segoe UI, Arial, sans-serif'; // design-guard-allow
    cols.forEach((col) => { ctx1.textAlign = col.align; ctx1.fillText(col.lbl, col.x, ty + 63); });
    let ry = ty + 76;
    mfRows.forEach((r, idx) => {
      ctx1.fillStyle = idx % 2 === 0 ? '#ffffff' : '#f8fafc'; // design-guard-allow
      ctx1.fillRect(0, ry, W1, 56);
      ctx1.strokeStyle = '#e2e8f0'; ctx1.strokeRect(0, ry, W1, 56); // design-guard-allow
      const vals = [
        r.mf, intFmt(r.hrs[0]), String(intVal(r.dir[0])), `${intVal(r.tl[0])}+${intVal(r.abs[0])}+${intVal(r.ieqa[0])}`,
        String(intVal(r.req[0])), String(intVal(r.req[1])), String(intVal(r.req[2])), String(intVal(r.avail[0])),
        (r.delta[0] >= 0 ? '+' : '') + intDelta(r.delta[0]),
        (r.delta[1] >= 0 ? '+' : '') + intDelta(r.delta[1]),
        (r.delta[2] >= 0 ? '+' : '') + intDelta(r.delta[2]),
      ];
      vals.forEach((v, ci) => {
        ctx1.textAlign = cols[ci].align;
        ctx1.font = ci === 0 || ci >= 4 ? 'bold 14px Segoe UI, Arial, sans-serif' : '13.5px Segoe UI, Arial, sans-serif';
        ctx1.fillStyle = ci >= 8 ? (String(v).startsWith('-') ? '#9b2c2c' : '#065f46') : ci === 4 ? '#1e3a5f' : '#0f172a'; // design-guard-allow
        ctx1.fillText(String(v), cols[ci].x, ry + 34);
      });
      ry += 56;
    });
    ctx1.fillStyle = '#e2e8f0'; ctx1.fillRect(0, ry, W1, 56); // design-guard-allow
    const totVals = [
      'DPS TOTAL', intFmt(dpsTot.hrs[0]), String(intVal(dpsTot.dir[0])), `${intVal(dpsTot.tl[0])}+${intVal(dpsTot.abs[0])}+${intVal(dpsTot.ieqa[0])}`,
      String(intVal(dpsTot.req[0])), String(intVal(dpsTot.req[1])), String(intVal(dpsTot.req[2])), String(intVal(dpsTot.avail[0])),
      (dpsTot.delta[0] >= 0 ? '+' : '') + intDelta(dpsTot.delta[0]),
      (dpsTot.delta[1] >= 0 ? '+' : '') + intDelta(dpsTot.delta[1]),
      (dpsTot.delta[2] >= 0 ? '+' : '') + intDelta(dpsTot.delta[2]),
    ];
    totVals.forEach((v, ci) => {
      ctx1.textAlign = cols[ci].align;
      ctx1.font = 'bold 15px Segoe UI, Arial, sans-serif';
      ctx1.fillStyle = ci >= 8 ? (String(v).startsWith('-') ? '#9b2c2c' : '#065f46') : '#0f172a'; // design-guard-allow
      ctx1.fillText(String(v), cols[ci].x, ry + 34);
    });
    const ay = ty + 400;
    ctx1.fillStyle = '#ffffff'; ctx1.fillRect(0, ay, W1, H1 - ay); // design-guard-allow
    ctx1.strokeStyle = '#9fb3c8'; ctx1.strokeRect(0, ay, W1, H1 - ay); // design-guard-allow
    ctx1.fillStyle = '#334e68'; ctx1.fillRect(0, ay, W1, 36); // design-guard-allow
    ctx1.textAlign = 'left';
    ctx1.fillStyle = '#ffffff'; ctx1.font = 'bold 14px Segoe UI, Arial, sans-serif'; // design-guard-allow
    ctx1.fillText(`O.T. ARF APPROVAL SUMMARY (${arf.label} — ${arf.wd} WORKING DAYS, ${shHrs} HRS/SHIFT)`, 16, ay + 24);
    ctx1.fillStyle = '#0f172a'; ctx1.font = 'bold 15px Segoe UI, Arial, sans-serif'; // design-guard-allow
    ctx1.fillText(`Shortage HC: ${arf.deltaHC}  |  OT Hours Required: ${intFmt(arf.otHrs)} Hrs  |  Permanent: ₹${intFmt(arf.permCostINR)}  |  Trainee/Contract: ₹${intFmt(arf.tempCostINR)}  |  TOTAL OT COST: ₹${intFmt(arf.totCostINR)}`, 18, ay + 84);
    const sumPng = c1.toDataURL('image/png');

    const c2 = document.createElement('canvas');
    const W2 = 1780, H2 = 690;
    c2.width = W2 * 2; c2.height = H2 * 2;
    const ctx2 = c2.getContext('2d');
    if (!ctx2) return;
    ctx2.scale(2, 2);
    ctx2.fillStyle = '#ffffff'; ctx2.fillRect(0, 0, W2, H2); // design-guard-allow
    ctx2.strokeStyle = '#cbd5e1'; ctx2.strokeRect(0, 0, W2, H2); // design-guard-allow
    ctx2.fillStyle = '#2c4a6e'; ctx2.fillRect(0, 0, W2, 42); // design-guard-allow
    ctx2.fillStyle = '#ffffff'; ctx2.font = 'bold 16px Segoe UI, Arial, sans-serif'; // design-guard-allow
    ctx2.fillText(`ASSEMBLY LINE UTILIZATION HEATMAP (${lineRows.length} LINES — ${m0L} / ${m1L} / ${m2L})`, 16, 27);
    const rowH = Math.max(24, Math.floor((H2 - 80) / Math.max(1, lineRows.length)));
    ctx2.fillStyle = '#e2e8f0'; ctx2.fillRect(0, 42, W2, 34); // design-guard-allow
    ctx2.fillStyle = '#0f172a'; ctx2.font = 'bold 13px Segoe UI, Arial, sans-serif'; // design-guard-allow
    ctx2.fillText('Line (MF)', 18, 64);
    ctx2.fillText(`${m0L} Shifts Req`, 310, 64);
    ctx2.fillText(`${m0L} Utilization %`, 480, 64);
    ctx2.fillText(`${m1L} Utilization %`, 940, 64);
    ctx2.fillText(`${m2L} Utilization %`, 1380, 64);
    let r2y = 76;
    lineRows.forEach((l, idx) => {
      ctx2.fillStyle = idx % 2 === 0 ? '#ffffff' : '#f8fafc'; // design-guard-allow
      ctx2.fillRect(0, r2y, W2, rowH);
      ctx2.strokeStyle = '#e2e8f0'; ctx2.strokeRect(0, r2y, W2, rowH); // design-guard-allow
      const ym = r2y + Math.floor(rowH / 2) + 5;
      ctx2.fillStyle = '#0f172a'; ctx2.font = 'bold 13.5px Segoe UI, Arial, sans-serif'; // design-guard-allow
      ctx2.fillText(`${l.line} (${l.mf})`, 18, ym);
      ctx2.font = '13px Segoe UI, Arial, sans-serif';
      ctx2.fillText(`${intVal(l.shiftsReq[0])} / ${intVal(l.availShifts[0])}`, 310, ym);
      [[480, l.utilPct[0]], [940, l.utilPct[1]], [1380, l.utilPct[2]]].forEach(([bx, pct]) => {
        ctx2.fillStyle = '#e2e8f0'; ctx2.fillRect(bx, r2y + 8, 290, Math.max(8, rowH - 16)); // design-guard-allow
        ctx2.fillStyle = pct >= 95 ? '#b83232' : pct >= 85 ? '#d69e2e' : '#3d8b7d'; // design-guard-allow
        ctx2.fillRect(bx, r2y + 8, Math.min(290, (pct / 100) * 290), Math.max(8, rowH - 16));
        ctx2.fillStyle = pct >= 95 ? '#9b2c2c' : '#0f172a'; // design-guard-allow
        ctx2.font = 'bold 13px Segoe UI, Arial, sans-serif';
        ctx2.fillText(`${Math.ceil(pct)}%`, bx + 302, ym);
      });
      r2y += rowH;
    });
    const utilPng = c2.toDataURL('image/png');

    buildPptxZipAndDownload(
      [
        {
          xml: wrapSlide('FFFFFF',
            makeTxBox(2, 'BarTop', 0, 0, 13.333, 0.25, makePara('', 10, false, '2C4A6E'), '2C4A6E') +
            makeTxBox(3, 'CoverT', 0.85, 2.2, 11.6, 1.4,
              makePara(`3-Month Manpower Plan & O.T. ARF : ${m0L}–${m2L}`, 32, true, '243B53', 'l') +
              makePara('SINGLE-SOURCE DEMAND.XLSX • EMPLOYEE_MASTER.XLSX • STRICT ROUNDUP', 14, true, '2F855A', 'l')
            ) +
            makeTxBox(4, 'CoverM', 0.85, 3.85, 11.6, 1.3,
              makePara(`${m0L} Required HC: ${intVal(dpsTot.req[0])} HC  |  Available: ${intVal(dpsTot.avail[0])} HC  |  Delta: ${dpsTot.delta[0] >= 0 ? '+' : ''}${intDelta(dpsTot.delta[0])} HC`, 13, true, '334E68', 'l') +
              makePara(`Trajectory: ${m0L} ${intVal(dpsTot.req[0])} → ${m1L} ${intVal(dpsTot.req[1])} → ${m2L} ${intVal(dpsTot.req[2])}  |  Report Date: ${dmy}`, 11.5, false, '475569', 'l')
            ) +
            makeTxBox(5, 'CoverF', 0, 7.15, 13.333, 0.35, makePara('Automated Manpower Planning Engine', 10, true, 'FFFFFF', 'r'), '243B53')
          ),
          imgs: [],
        },
        {
          xml: wrapSlide('F1F5F9',
            makeTxBox(2, 'HdrBg', 0, 0, 13.333, 0.64, makePara('', 10, false, '2C4A6E'), '2C4A6E') +
            makeTxBox(3, 'HdrT', 0.22, 0.06, 9.6, 0.34, makePara(`3-Month Manpower Requirement & O.T. ARF (${m0L}–${m2L})`, 15, true, 'FFFFFF', 'l')) +
            makeTxBox(4, 'HdrS', 0.22, 0.38, 9.6, 0.24, makePara('Single Source: Demand.xlsx + Employee_Master.xlsx + Manpower_Routing_Master.xlsx', 9.5, false, 'D9E2EC', 'l')) +
            makeTxBox(5, 'Badge', 9.85, 0.10, 3.26, 0.44, makePara('MANPOWER & ARF', 11.5, true, '243B53', 'c'), 'DCE8F2') +
            makePic(6, 'MpSum', 'rId2', 0.24, 0.78, 12.85, 6.08) +
            makeTxBox(7, 'FtrL', 0.24, 7.05, 8.8, 0.30, makePara('Auto-feeds Biometric Manpower & Control Tower daily plan targets (Whole Integer HC)', 8.5, false, '64748B', 'l')) +
            makeTxBox(8, 'FtrR', 10.5, 7.05, 2.55, 0.30, makePara('Manpower Plan', 9.5, true, '2C4A6E', 'r'))
          ),
          imgs: [{ rId: 'rId2', name: 'mp_summary.png', dataUrl: sumPng }],
        },
        {
          xml: wrapSlide('F1F5F9',
            makeTxBox(2, 'HdrBg', 0, 0, 13.333, 0.64, makePara('', 10, false, '243B53'), '243B53') +
            makeTxBox(3, 'HdrT', 0.22, 0.06, 9.6, 0.34, makePara(`Assembly Line Capacity & Utilization Heatmap (${m0L}–${m2L})`, 15, true, 'FFFFFF', 'l')) +
            makeTxBox(4, 'HdrS', 0.22, 0.38, 9.6, 0.24, makePara('Amber = 85–95% High Load • Crimson = >95% Capacity Bottleneck', 9.5, false, 'D9E2EC', 'l')) +
            makeTxBox(5, 'Badge', 9.85, 0.10, 3.26, 0.44, makePara('LINE CAPACITY', 11.5, true, '243B53', 'c'), 'DCE8F2') +
            makePic(6, 'MpUtil', 'rId2', 0.24, 0.74, 12.85, 6.18) +
            makeTxBox(7, 'FtrL', 0.24, 7.05, 8.8, 0.30, makePara('Line_Capacity_Policy.xlsx + Manpower_Routing_Master.xlsx', 8.5, false, '64748B', 'l')) +
            makeTxBox(8, 'FtrR', 10.5, 7.05, 2.55, 0.30, makePara('Utilization', 9.5, true, '243B53', 'r'))
          ),
          imgs: [{ rId: 'rId2', name: 'mp_util.png', dataUrl: utilPng }],
        },
      ],
      `Manpower_Plan_OT_ARF_${m0L}_${m2L}.pptx`,
      '2C4A6E'
    );
  }

  function registerWindowGlobals() {
    Object.assign(window, {
      setInvSubView,
      setInvRiskFilter,
      toggleInvIncludeQI,
      toggleInvRow,
      filterInvBySupplier,
      filterInvByPlanner,
      resetInvLocalFilters,
      toggleInvPresentMode,
      exitInvPresentMode,
      renderInventoryTowerTab,
      openNewInvEscModal,
      openEditInvEscModal,
      closeInvEscModal,
      saveInvEscModal,
      quickResolveInvEsc,
      deleteInvEscModal,
      exportInvShortageCSV,
      exportInvWhereUsedCSV,
      downloadInventoryTowerPPTX,
      setMPCSubView,
      drillMPCToMF,
      toggleMPCLineDrill,
      resetMPCWhatIf,
      toggleMPCalcPresentMode,
      exitMPCalcPresentMode,
      handleMPCalcTemplateUpload,
      clearMPCalcLocalOverrides,
      downloadMPCalcFinalExcel,
      downloadMPCalcFinalPNG,
      downloadMPCalcFullXLSX,
      renderMPCalcTab,
      printOTARF,
      exportMPCalcSummaryCSV,
      exportMPCalcPartsCSV,
      exportOTARFCSV,
      downloadMPCalcPPTX,
      saveARFSignatory,
      resetARFSignatories,
    });
  }

  return {
    syncFromData,
    populateDropdowns,
    renderInventoryTowerTab,
    renderMPCalcTab,
    closeInvEscModal,
    exitInvPresentMode,
    exitMPCalcPresentMode,
    registerWindowGlobals,
  };
}
