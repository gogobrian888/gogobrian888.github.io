# Evidence blocks for the research question pages (item 6 adjustment, 2027-01-02).
# Tables for the five finance records are computed from the derived-result CSVs published on Zenodo
# (downloaded read-only into /workspace/geo/zenodo/files/<dataset id>/). Tables for the other records
# use numbers written in the Zenodo record description; every number is checked by build-qa-pages.py.

import glob
import os

FILES = "/workspace/geo/zenodo/files"


def csv(ds, name):
    import pandas as pd
    return pd.read_csv(glob.glob(f"{FILES}/{ds}/*/{name}")[0], dtype={"ticker": str, "etf": str})


def fmt_twd(x):
    return f"{x:,.0f}"


def build():
    ev = {}

    # 1 hardware ROI (numbers from record description)
    ev["25708385"] = dict(
        definition="本機 AI 硬體回本模擬，是用 2026-12-28 的市場價格、電價與外包費率，估算購買高階電腦在本機執行 AI 工作後，多久能從省下或賺到的金額中收回硬體成本。",
        caption="回本時間比較（價格蒐集日 2026-12-28）",
        head=["情境", "硬體成本", "回本時間", "備註"],
        rows=[
            ["純消費帳：只用來聊天", "紀錄未列", "273.76 個月（22.8 年）", "紀錄評為不值得投資"],
            ["生產設備帳，嚴格會計", "NT$370,300（Apple M5 Max 雙機）", "11.83 個月", "每月淨效益 NT$31,315；36 個月 ROI +204.44%"],
            ["生產設備帳，實務會計", "扣除 NT$50,000 工作必需筆電與 30% 殘值", "7.16 個月", "ROI +402.81%"],
            ["生產設備帳，嚴格會計，自動化使用率 20%", "同上", "36.61 個月", "接近 3 年硬體折舊上限"],
        ],
        source="數字取自 Zenodo 紀錄 10.5281/zenodo.25708385 的摘要。",
        code_links=[("程式碼（GitHub）", "https://github.com/gogobrian888/local-ai-dual-machine-roi-lab"),
                    ("程式碼（Zenodo SW-03，MIT）", "https://doi.org/10.5281/zenodo.25708387"),
                    ("互動計算機", "https://gogobrian888.github.io/tools/local-ai-roi/")],
        snippet=None,
        howto=["開啟 GitHub 專案 gogobrian888/local-ai-dual-machine-roi-lab，依其中 README 的說明安裝與執行。",
               "紀錄記載 local-ai-dual-machine-roi-lab v1.0.0 的 6/6 項單元與稽核檢查全部通過。",
               "也可以直接用官網的互動計算機改變使用率與價格，看回本月數怎麼變。"],
    )

    # 2 retirement withdrawal
    w = csv("25822462", "table3_five_rule_welfare_30yr_35yr.csv")
    w = w[(w.horizon_years == 35) & (w.block_length_months == 24)]
    rules = [("Fixed 4% (Bengen)", "固定提領 4%"), ("Const-Pct 4%", "固定比例 4%"), ("Guyton-Klinger +/-20%", "Guyton-Klinger ±20%"),
             ("Bounded 3/4/5% (S3)", "有下限的 3/4/5%"), ("Joint 3/4/5% + DD-20% (S4)", "3/4/5% 加回撤減碼")]
    markets = [("Taiwan", "台灣"), ("United States", "美國"), ("Global Developed", "全球已開發")]
    rows = []
    for key, zh in rules:
        row = [zh]
        for mk, _ in markets:
            r = w[(w.market == mk) & (w.rule_70_30 == key)].iloc[0]
            row += [f"{r.crra_ce_gamma6:.3f}", f"{r.survival_pct:.2f}%"]
        rows.append(row)
    ev["25822445"] = dict(
        definition="退休提領規則，是退休後每年從投資組合領出生活費的計算方法；這份研究比較五種規則，以及股票配置比例和遇到大跌時減碼的做法，在台灣、美國與全球已開發市場的結果。",
        caption="五種提領規則比較：35 年期、股票／存款 70/30、區塊長度 24 個月",
        rows=rows,
        head=["提領規則", "台灣 CRRA（gamma = 6）", "台灣 35 年存活率", "美國 CRRA（gamma = 6）", "美國 35 年存活率", "全球已開發 CRRA（gamma = 6）", "全球已開發 35 年存活率"],
        source="資料：Zenodo 衍生資料集 10.5281/zenodo.25822462 的 table3_five_rule_welfare_30yr_35yr.csv。資料期間：台灣 2003-07 至 2026-10、美國 1926-07 至 2024-06、全球已開發 23 市場 1990-07 至 2024-09。",
        code_links=[("程式碼（GitHub，MIT）", "https://github.com/gogobrian888/retirement-decumulation-withdrawal-lab"),
                    ("程式碼（Zenodo，MIT）", "https://doi.org/10.5281/zenodo.25822460"),
                    ("衍生資料集（Zenodo，CC BY 4.0）", "https://doi.org/10.5281/zenodo.25822462"),
                    ("衍生資料集（Hugging Face）", "https://huggingface.co/datasets/rockguitar/retirement-decumulation-derived-results")],
        snippet_ds="25822462",
        snippet='''import pandas as pd
welfare = pd.read_csv("table3_five_rule_welfare_30yr_35yr.csv")
print(welfare[(welfare["horizon_years"] == 35) & (welfare["block_length_months"] == 24)][
    ["market", "rule_70_30", "survival_pct", "p10_worst_annual_spend_w0_100", "crra_ce_gamma6"]
])''',
        howto=["下載衍生資料集 10.5281/zenodo.25822462 並解壓縮，在該資料夾執行上面的 Python 片段，即可列出上表的 35 年期數字。",
               "下載程式碼 gogobrian888/retirement-decumulation-withdrawal-lab，執行 python3 run_all.py：檢查凍結設定的 SHA-256、12 項設計邏輯測試，並逐格比對 9 張已發表表格。",
               "有網路時可執行 python3 run_all.py --full-rebuild，從公開原始資料重新下載並重跑第 1 至 3 步。"],
    )

    # 3 DCA
    t = csv("25833865", "table2_module_a_six_etf_summary.csv")
    per = csv("25833865", "table1_etf_verification_summary.csv")
    rows = []
    for _, r in t.iterrows():
        tk = str(r.ticker)
        p = per[per.ticker == r.ticker].iloc[0]
        rows.append([tk, f"{p.start_date} 至 {p.end_date}", fmt_twd(r.total_contributed_twd), fmt_twd(r.plain_dca_wealth_twd),
                     f"{r.plain_dca_xirr_pct:.2f}%", fmt_twd(r.tp30_s100_d10_wealth_twd), f"{r.tp30_s100_d10_gap_pct:.2f}%",
                     f"{int(r.trailing_grid_wins)}/{int(r.trailing_grid_total)}"])
    ev["25833744"] = dict(
        definition="定期定額（DCA）是每月固定投入一筆錢買進；「漲了就賣、跌了再買」是在價格從高點上漲一定幅度時賣出、回檔時再買回的擇時做法。",
        caption="六檔台灣股票 ETF：每月定期定額與「+30% 停利／全部賣出／-10% 回檔再進場」比較（每月投入金額見累計投入）",
        head=["ETF", "資料期間", "累計投入（TWD）", "定期定額終值（TWD）", "定期定額 XIRR", "停利做法終值（TWD）", "停利做法相對定期定額差距", "12 種追蹤高點規則勝過定期定額的數量"],
        rows=rows,
        source="資料：Zenodo 衍生資料集 10.5281/zenodo.25833865 的 table2_module_a_six_etf_summary.csv 與 table1_etf_verification_summary.csv。資料截止：2026-11-30。",
        code_links=[("程式碼（GitHub，MIT）", "https://github.com/gogobrian888/dca-vs-rally-selling-lab"),
                    ("程式碼（Zenodo，MIT）", "https://doi.org/10.5281/zenodo.25833852"),
                    ("衍生資料集（Zenodo，CC BY 4.0）", "https://doi.org/10.5281/zenodo.25833865"),
                    ("衍生資料集（Hugging Face）", "https://huggingface.co/datasets/rockguitar/dca-vs-rally-selling-derived-results")],
        snippet_ds="25833865",
        snippet='''import json, pandas as pd

t1 = pd.read_csv("table1_etf_verification_summary.csv")
t3 = pd.read_csv("table3_module_a_0050_full_grid.csv")
t4 = pd.read_csv("table4_module_b_0050_lumpsum_frontier.csv")
master = json.load(open("p3_master_derived_results.json", encoding="utf-8"))

print(t1[["ticker", "cagr_pct", "max_drawdown_pct"]])
print("Module A wins:", master["results"]["module_a_overall"])''',
        howto=["下載衍生資料集 10.5281/zenodo.25833865 並解壓縮，執行上面的 Python 片段，可看到各 ETF 的年複合成長率、最大回撤與模組 A 的勝出統計。",
               "下載程式碼 gogobrian888/dca-vs-rally-selling-lab，執行 python3 run_all.py --verify-only：離線跑 10 項已知答案測試，並核對主要數字。",
               "依 data/DATA_SOURCES.md 從台灣證券交易所與中央銀行重建輸入資料後，執行 python3 run_all.py --data-dir <資料夾> --out-dir results_rerun 做逐格比對。"],
    )

    # 4 high dividend
    d = csv("25830964", "table2_after_tax_backtest_master.csv")
    s = csv("25830964", "table3_sharpe_ratios.csv")
    rows = []
    for win, label in [("w1", "期間一"), ("w2", "期間二（13 年）")]:
        sub = d[(d.window == win) & (d.w0_twd == 1000000) & (d.scenario == "B")]
        for _, r in sub.iterrows():
            sh = s[(s.window == win) & (s.etf == r.etf) & (s.scenario == "B")]
            rows.append([label, f"{r.start_date} 至 {r.end_date}", str(r.etf), fmt_twd(r.end_assets_twd), f"{r.cagr*100:.2f}%",
                         f"{sh.sharpe_ratio.iloc[0]:.2f}" if len(sh) else "—", f"{r.max_drawdown*100:.2f}%"])
    ev["25830937"] = dict(
        definition="稅後總報酬，是把配息再投資、並扣掉股利所得稅、補充保費與交易成本之後，投資最後剩下的金額換算成的報酬率。",
        caption="稅後比較：28% 分離課稅情境（B），起始 TWD 1,000,000，股息再投資",
        head=["期間", "資料期間", "ETF", "稅後終值（TWD）", "年複合成長率", "Sharpe 比率", "最大回撤"],
        rows=rows,
        source="資料：Zenodo 衍生資料集 10.5281/zenodo.25830964 的 table2_after_tax_backtest_master.csv 與 table3_sharpe_ratios.csv。資料截止：2026-12-29。",
        code_links=[("程式碼（GitHub，MIT）", "https://github.com/gogobrian888/high-dividend-etf-after-tax-lab"),
                    ("程式碼（Zenodo，MIT）", "https://doi.org/10.5281/zenodo.25830956"),
                    ("衍生資料集（Zenodo，CC BY 4.0）", "https://doi.org/10.5281/zenodo.25830964"),
                    ("衍生資料集（Hugging Face）", "https://huggingface.co/datasets/rockguitar/high-dividend-etf-after-tax-derived-results")],
        snippet_ds="25830964",
        snippet='''import pandas as pd

df = pd.read_csv("table2_after_tax_backtest_master.csv")
w1_1m = df[(df["window"] == "w1") & (df["w0_twd"] == 1_000_000) & (df["scenario"] == "B")]
print(w1_1m[["etf", "end_assets_twd", "cagr", "max_drawdown", "total_tax_twd", "total_nhi_twd"]])''',
        howto=["下載衍生資料集 10.5281/zenodo.25830964 並解壓縮，執行上面的 Python 片段，可列出期間一、起始 100 萬、28% 分離課稅下各 ETF 的稅後終值。",
               "下載程式碼 gogobrian888/high-dividend-etf-after-tax-lab，執行 python3 run_all.py --verify-only：離線跑 31 項確定性自我測試。",
               "重建輸入資料後，執行 python3 run_all.py --data-dir <資料夾> --out-dir results_rerun，重跑全部情境並逐格比對。"],
    )

    # 5 leveraged
    l = csv("25831119", "table2_main_backtest_results.csv")
    names = {"idx100_bh_0050": "100% 0050 買進持有", "lev50_cash_quarterly": "50% 兩倍槓桿＋50% 現金，每季再平衡",
             "lev100_bh": "100% 兩倍槓桿買進持有", "lev50_cash_annual": "50% 兩倍槓桿＋50% 現金，每年再平衡",
             "idx50_cash_quarterly": "50% 0050＋50% 現金，每季再平衡"}
    rows = []
    for per_key, label in [("P1_real_00631L_2014_2026", "期間一：實際 00631L，2014-10-31 至 2026-12-30"), ("P2_synth2x_2003_2026_c1.04%", "期間二：合成兩倍，2003-06-30 至 2026-12-30")]:
        for k, zh in names.items():
            sub = l[(l.period == per_key) & (l.strategy == k) & (l.fee_spec == "primary_0.1425%")]
            if not len(sub):
                continue
            r = sub.iloc[0]
            rows.append([label, zh, fmt_twd(r.end_val_twd), f"{r.cagr_pct:.2f}%", f"{r.sharpe:.3f}", f"{r.mdd_pct:.2f}%"])
    ev["25831094"] = dict(
        definition="「50% 兩倍槓桿 ETF 加 50% 現金」是把一半資金放在每日兩倍槓桿股票 ETF、一半放現金，並定期再平衡回 50/50 的組合。",
        caption="主要比較：起始 TWD 1,000,000，手續費 0.1425%，賣出證交稅 0.1%",
        head=["期間", "策略", "終值（TWD）", "年複合成長率", "Sharpe 比率", "最大回撤"],
        rows=rows,
        source="資料：Zenodo 衍生資料集 10.5281/zenodo.25831119 的 table2_main_backtest_results.csv。資料截止：2026-12-30。",
        code_links=[("程式碼（GitHub，MIT）", "https://github.com/gogobrian888/leveraged-etf-cash-50-50-lab"),
                    ("程式碼（Zenodo，MIT）", "https://doi.org/10.5281/zenodo.25831114"),
                    ("衍生資料集（Zenodo，CC BY 4.0）", "https://doi.org/10.5281/zenodo.25831119"),
                    ("衍生資料集（Hugging Face）", "https://huggingface.co/datasets/rockguitar/leveraged-etf-cash-derived-results")],
        snippet_ds="25831119",
        snippet='''import pandas as pd

df = pd.read_csv("table2_main_backtest_results.csv")
print(df[(df["fee_spec"] == "primary_0.1425%") & (df["strategy"].isin(["idx100_bh_0050", "lev50_cash_quarterly", "lev100_bh"]))][["period", "strategy", "end_val_twd", "cagr_pct", "sharpe", "mdd_pct"]])''',
        howto=["下載衍生資料集 10.5281/zenodo.25831119 並解壓縮，執行上面的 Python 片段，可列出兩個期間三種策略的終值、年複合成長率、Sharpe 與最大回撤。",
               "下載程式碼 gogobrian888/leveraged-etf-cash-50-50-lab，執行 python3 run_all.py：離線跑 20 項確定性合成單元測試。",
               "重建輸入資料後，加上 --data-dir 重跑完整回測並逐格比對。"],
    )

    # 6 staying invested
    p = csv("25836236", "table2_all55_full_is_oos.csv")
    rows = []
    for sid, zh in [("BH_EW", "買進持有（基準）"), ("E_MomTrend_12-1m_K3_SMA200_M", "預先登記的主要規則：12-1 動能，跌破 200 日均線轉存款"),
                    ("A_Mom_6-1m_K3_Q", "樣本外最佳規則：每季 6-1 動能輪動，一直持有")]:
        r = p[p.Strategy_ID == sid].iloc[0]
        rows.append([zh, sid, fmt_twd(r.IS_Wealth_TWD), fmt_twd(r.OOS_Wealth_TWD), fmt_twd(r.Full_Wealth_TWD), f"{r['Full_MDD_%']:.2f}%"])
    ev["25836204"] = dict(
        definition="出場擇時是在價格跌破趨勢（例如 200 日均線）時把股票賣成存款、之後再買回；「一直持有」則是不管漲跌都持有股票。",
        caption="每 NT$1,000,000 起始資金的終值比較（TWD）：樣本內 2008-2017、樣本外 2018-2026、全期間 2008-2026",
        head=["策略", "規則代號", "樣本內終值", "樣本外終值", "全期間終值", "全期間最大回撤"],
        rows=rows,
        source="資料：Zenodo 衍生資料集 10.5281/zenodo.25836236 的 table2_all55_full_is_oos.csv。範圍：台灣證券交易所市值最大的 15 檔股票，2008-2026。",
        code_links=[("程式碼（GitHub，MIT）", "https://github.com/gogobrian888/staying-invested-vs-cash-exit-lab"),
                    ("程式碼（Zenodo，MIT）", "https://doi.org/10.5281/zenodo.25836227"),
                    ("衍生資料集（Zenodo，CC BY 4.0）", "https://doi.org/10.5281/zenodo.25836236"),
                    ("衍生資料集（Hugging Face）", "https://huggingface.co/datasets/rockguitar/staying-invested-vs-cash-exit-derived-results")],
        snippet_ds="25836236",
        snippet='''import pandas as pd
df = pd.read_csv("table2_all55_full_is_oos.csv")
print(df[df["Strategy_ID"].isin(["BH_EW", "E_MomTrend_12-1m_K3_SMA200_M", "A_Mom_6-1m_K3_Q"])][
    ["Strategy_ID", "IS_Wealth_TWD", "OOS_Wealth_TWD", "Full_Wealth_TWD"]
])''',
        howto=["下載衍生資料集 10.5281/zenodo.25836236 並解壓縮，執行上面的 Python 片段，可列出上表三個策略的終值。",
               "下載程式碼 gogobrian888/staying-invested-vs-cash-exit-lab，執行 python3 run_all.py --verify-only：離線跑兩套各 12 項測試，並核對主要數字與 32 項數字追溯。",
               "依 data/DATA_SOURCES.md 重建輸入資料後，執行 python3 run_all.py --data-dir <資料夾> --out-dir results_rerun 做逐格比對。"],
    )

    # 7 guardrails (numbers from description)
    ev["25831726"] = dict(
        definition="提領護欄是事先訂好的規則：當目前提領率超出初始提領率一定範圍時，就把每年提領金額往上或往下調整；「只調整提領」表示資產配置維持不變。",
        caption="有上下限的 Guyton-Klinger 護欄與固定提領比較（數字取自紀錄摘要）",
        head=["指標", "有上下限的護欄（初始實質支出的 85%-120%）", "比較對象", "差距"],
        rows=[
            ["30 年存活率（rho = +0.5，60/40）", "83.61%", "固定提領 4.5%：70.28%", "+13.33 個百分點"],
            ["90% 存活率所需退休本金", "108.50", "123.30", "少 12.0%"],
            ["95% 存活率所需退休本金", "121.28", "138.10", "少 12.2%"],
            ["跨市場拔靴法存活率增加：台灣", "—", "—", "+12.31 個百分點"],
            ["跨市場拔靴法存活率增加：美國", "—", "—", "+12.56 個百分點"],
            ["跨市場拔靴法存活率增加：全球已開發", "—", "—", "+14.09 個百分點"],
        ],
        source="數字取自 Zenodo 紀錄 10.5281/zenodo.25831726 的摘要。參數情境 rho = +0.5、60/40；跨市場拔靴法假設實質股票年複合成長率 5.0%。",
        code_links=[("程式碼（Zenodo，MIT）", "https://doi.org/10.5281/zenodo.25831752"),
                    ("衍生資料集（Zenodo，CC BY 4.0）", "https://doi.org/10.5281/zenodo.25831758")],
        snippet=None,
        howto=["從 Zenodo 下載程式碼 10.5281/zenodo.25831752 並解壓縮。",
               "依壓縮檔內 README 的說明執行，重現摘要中的存活率與所需本金。",
               "衍生資料集 10.5281/zenodo.25831758 收錄計算結果，可逐項對照。"],
    )

    # 8 pensions
    ev["25830802"] = dict(
        definition="自備退休本金，是扣掉勞保老年年金與勞退新制之後，家庭還需要自己存下的退休資產。",
        caption="60 歲請領、計入兩項公共年金後，自備退休資產的變化（2026 年實質 TWD）",
        head=["家戶", "未計年金", "計入兩項年金（60 歲請領）", "減少幅度", "年金打七折（h = 0.70）時減少幅度"],
        rows=[
            ["家戶一", "TWD 16.25M", "TWD 10.61M", "34.7%", "26.8%"],
            ["家戶二", "TWD 20.55M", "TWD 10.68M", "48.0%", "38.8%"],
            ["家戶三", "TWD 30.00M", "TWD 12.67M", "57.8%", "45.9%"],
        ],
        source="數字取自 Zenodo 紀錄 10.5281/zenodo.25830802 的摘要。配置 0050／存款 70/30，3%-4%-5% 彈性提領；BOOT24，10,000 條路徑，420 個月；台灣樣本 2003-07 至 2026-10。資料截止：2026-10。",
        code_links=[("程式碼（Zenodo，MIT）", "https://doi.org/10.5281/zenodo.25830827"),
                    ("衍生資料集（Zenodo，CC BY 4.0）", "https://doi.org/10.5281/zenodo.25830837")],
        snippet=None,
        howto=["從 Zenodo 下載程式碼 10.5281/zenodo.25830827 並解壓縮。",
               "依壓縮檔內 README 的說明執行，重現自備本金與 35 年存活率。",
               "衍生資料集 10.5281/zenodo.25830837 收錄計算結果，可逐項對照。"],
    )

    # 9 audit toolkit
    ev["25642248"] = dict(
        definition="回測檢查工具是一組程式，用來找出歷史回測中常見的資料與計算錯誤，例如股票分割沒有調整、Sharpe 比率沒有扣除利率基準。",
        caption="工具包含的檢查項目（取自紀錄說明）",
        head=["模組", "檢查或計算內容", "紀錄中的例子或參數"],
        rows=[
            ["tw_etf_audit.data_audit", "自動偵測並向後修正未調整的分割；10 項回測合理性檢查", "0050 在 2025-06-18 一拆四造成的價格斷層"],
            ["tw_etf_audit.metrics", "ACT/365 XIRR、Sharpe 是否扣除利率基準的診斷、20 個交易日循環區塊拔靴法 95% 信賴區間、最大回撤", "—"],
            ["tw_etf_audit.taiwan_tax", "股利所得 54C 稅額、二代健保補充保費、ETF 與股票交易成本", "8.5% 抵減、上限 TWD 80,000，或 28% 分離課稅；補充保費 2.11%，單次給付 TWD 20,000 門檻"],
        ],
        source="內容取自 Zenodo 紀錄 10.5281/zenodo.25642248 的說明。版本 1.0.0，發布日 2026-12-25。",
        code_links=[("工具本身（Zenodo，MIT）", "https://doi.org/10.5281/zenodo.25642248")],
        snippet=None,
        howto=["從 Zenodo 下載 10.5281/zenodo.25642248 的 tw-etf-backtest-audit-lab-v1.0.0.zip 並解壓縮。",
               "需要 Python 3.10 以上，不需額外套件；依壓縮檔內 README 安裝並執行。",
               "執行附帶的自動單元測試，確認安裝正確。"],
    )

    # 10 de-identification
    ev["25375725"] = dict(
        definition="去識別化是在資料交給模型之前，把姓名、帳號等可以認出個人的內容換成代碼；雙向表示模型輸出後，再把代碼換回原本的資料。",
        caption="測試結果（N = 200 筆合成高資產客戶投資組合資料，固定亂數種子 20261214，64GB Apple Silicon M5 Max）",
        head=["指標", "結果", "單位"],
        rows=[
            ["閘道平均總延遲", "0.1261±0.0638", "毫秒"],
            ["延遲 P95", "0.1398", "毫秒"],
            ["上下文個人資料暴露率", "0.00%", "比例"],
            ["雙向資料還原正確率", "100.00%", "比例"],
            ["對外網路傳出", "0", "位元組"],
        ],
        source="數字取自 Zenodo 紀錄 10.5281/zenodo.25375725 的摘要。測試資料為合成資料。紀錄發布日 2026-12-18。",
        code_links=[],
        snippet=None,
        howto=["這筆 Zenodo 紀錄只附論文 PDF，沒有附程式碼。",
               "測試設定（N = 200、固定亂數種子 20261214、64GB Apple Silicon M5 Max）寫在紀錄摘要中，可作為重做測試的依據。"],
    )
    return ev
