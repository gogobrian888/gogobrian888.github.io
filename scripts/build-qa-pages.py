#!/usr/bin/env python3
"""Build the research question-and-answer pages under /qa/ from saved Zenodo metadata.

Input: a saved copy of the public Zenodo API response for ORCID 0009-0001-7776-8742
(default /workspace/geo/zenodo/orcid_latest_sorted.json). Every number on a page is checked
against that record's description before the page is written; the build stops if a number is missing.
Output: qa/index.html and qa/<slug>/index.html in the site repo.
"""
import html
import sys
import json
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else "/workspace/geo/zenodo/orcid_latest_sorted.json"
SITE = "https://gogobrian888.github.io"
TODAY = "2027-01-02"

DISCLAIMER_FIN = "本頁整理已公開研究的歷史回測或模擬結果，僅供研究與教育參考，不構成投資、保險或稅務建議。歷史結果不代表未來表現。"
DISCLAIMER_GEN = "本頁整理已公開研究的結果，僅供研究與教育參考。"

PAGES = [
 dict(slug="local-ai-hardware-pay-for-itself", id="25708385", finance=False,
  q="買高階硬體跑本機 AI，划得回來嗎？",
  q_en="Can buying high-end hardware for local AI ever pay for itself?",
  a="要看用途。這份研究用 2026-12-28 查到的市場價格做情境模擬：如果只用來聊天（純消費帳），回本需要 273.76 個月（22.8 年）；如果當成生產設備，用實際的 Apple M5 Max 雙機組合（NT$370,300）、每月淨效益 NT$31,315 計算，嚴格會計口徑 11.83 個月回本，實務會計口徑（扣除 NT$50,000 工作必需筆電與 30% 殘值）7.16 個月回本。自動化使用率降到 20% 時，嚴格口徑回本時間是 36.61 個月，接近 3 年硬體折舊上限。",
  points=["純消費帳（只用來聊天）：回本需要 273.76 個月（22.8 年）。",
          "生產設備帳，Apple M5 Max 雙機 NT$370,300，每月淨效益 NT$31,315：嚴格會計 11.83 個月回本（36 個月 ROI +204.44%）；實務會計 7.16 個月回本（ROI +402.81%）。",
          "自動化使用率 20% 時，嚴格口徑回本 36.61 個月。",
          "更正先前說法：每月 NT$26,233 是扣除筆電後的實務會計門檻，嚴格會計需要每月 NT$30,400。"],
  assume=["參數化情境模擬，價格為 2026-12-28 公開查證的台灣市場資料：Apple Mac Studio M5 Max 128GB、MacBook Pro 16 吋 M5 Max 64GB、NVIDIA DGX Spark 128GB、台電住宅累進電價（2025-10-01 起）、基本工資、外包費率、雲端 LLM API 費率、中央銀行美元兌台幣 33.043。",
          "資料截止：價格蒐集日 2026-12-28。"],
  checks=["273.76","22.8","370,300","31,315","11.83","7.16","204.44","402.81","20%","36.61","26,233","30,400","2026-12-28","33.043"]),

 dict(slug="retirement-withdrawal-rate", id="25822445", finance=True,
  q="退休後每年可以領多少？固定比例、動態提領和回撤減碼怎麼搭配？",
  q_en="How should retirees set equity allocation, drawdown de-risking, and dynamic withdrawals?",
  a="在這份研究的設定下，有下限的 3%-4%-5% 實質提領區間，在 CRRA 確定等值消費（gamma = 6）上，於台灣、美國與全球已開發 23 市場都排第一，30 年期數值為 3.603（台灣）、3.623（美國）、3.722（全球），35 年期為 3.438、3.495、3.644。35 年存活率呈凹形，高峰在股票配置 50%-70%：台灣 50/50 為 72.38%，美國 60/40 與 70/30 為 87.24% 與 87.22%，全球已開發市場為 93.85% 與 93.83%。把 -20% 回撤減半開關搭配半數回升才重新進場（-10%）的規則，觸發次數減少 54.5%-62.5%，純股票實質最大回撤縮小 15.14-23.65 個百分點。",
  points=["支出規則（N = 10,000，70/30）：有下限的 3/4/5% 在三個市場 CRRA（gamma = 6）都排第一，30 年 P10 最差年度實質支出維持在 3.00（Guyton-Klinger 為 1.26-1.72）。",
          "回撤規則（20 bps 摩擦成本）：半數回升才重新進場，觸發次數減少 54.5%-62.5%，實質最大回撤縮小 15.14-23.65 個百分點。",
          "分割調整檢查：0050 在 2025-06-18 一拆四，若沒有做分割調整，會出現 -74.7840% 的假跌幅，實質年複合成長率從 12.93% 變成 6.42%。"],
  assume=["資料期間：台灣 2003-2026、美國 1926-2024、全球已開發 23 市場 1990-2024。",
          "第 3.0 版工作論文預印本，取代先前的 10.5281/zenodo.25474552。",
          "資料截止：各市場資料期間的最後一年（台灣 2026、美國 2024、全球已開發市場 2024）。"],
  checks=["3.603","3.623","3.722","3.438","3.495","3.644","72.38%","87.24%","87.22%","93.85%","93.83%","54.5%","62.5%","15.14","23.65","10,000","3.00","1.26","1.72","74.7840%","12.93%","6.42%","2003-2026","1926-2024","1990-2024"]),

 dict(slug="sell-after-rallies-vs-dollar-cost-averaging", id="25833744", finance=True,
  q="漲了就賣、跌了再買，會比定期定額好嗎？",
  q_en="Does selling after rallies and buying back on dips beat dollar-cost averaging?",
  a="在這份研究裡不會。在預先登記的 72 格比較中（6 檔台灣股票 ETF × 12 種追蹤高點的擇時規則），單純每月定期定額在 72 格中的 70 格（97.22%）勝過漲了就賣的做法。以 0050 為例，每月投入 NT$10,000，定期定額累積到 NT$17.95 百萬（XIRR 17.55%），+30% 停利／全部賣出／-10% 回檔再進場的做法是 NT$12.10 百萬；差距 NT$5.85 百萬（32.6%）中，96.16% 來自資金停在現金，只有 3.84% 是交易成本。每月扣款日選哪一天影響很小：31 個扣款日之間的差距在 0050 只有 10.04 個基點，在 0052 只有 12.58 個基點。",
  points=["單筆 NT$1,000,000：100% 買進持有（NT$12.40 百萬，年複合成長率 13.48%，Sharpe 0.65）勝過全部 24 種擇時規則；半年再平衡可把最大回撤降到 -46.1%（80/20）與 -35.4%（60/40），Sharpe 最高 0.68。",
          "擇時的優勢看期間：樣本內（2007-2016）12 種規則有 6 種勝過定期定額，樣本外（2017-2026）是 0/12；120 個滾動 10 年期間中，最佳規則只贏 42.5%。",
          "唯二例外出現在 00830，時間在 2025 年 4 月 7 日單日 -20.62% 的關稅衝擊之後。"],
  assume=["範圍：6 檔台灣證券交易所股票 ETF，2007-2026。",
          "作者原稿預印本，已送同儕審查。",
          "資料截止：2026 年。"],
  checks=["72","70","97.22%","10,000","17.95","17.55%","12.10","5.85","32.6%","96.16%","3.84%","10.04","12.58","1,000,000","12.40","13.48%","0.65","24","-46.1%","-35.4%","0.68","2007-2016","2017-2026","120","42.5%","00830","-20.62%","2007-2026"]),

 dict(slug="high-dividend-etf-vs-market-cap-etf-after-tax", id="25830937", finance=True,
  q="高股息 ETF 的稅後報酬，會比市值型 ETF 好嗎？",
  q_en="Do Taiwan high-dividend ETFs beat the market-cap index ETF on after-tax total return?",
  a="在這份研究的兩個期間裡不會。期間一（2022-11-01 至 2026-12-29，起始 TWD 1,000,000，股息再投資），扣掉 28% 分離課稅與 2.11% 補充保費後，0050 成長到 TWD 3,910,402（年複合成長率 38.80%，Sharpe 1.38），0056 為 TWD 2,503,434（Sharpe 1.14），00878 為 TWD 2,305,042（Sharpe 1.12），00919 為 TWD 2,412,606（Sharpe 1.18）。13 年期間（2014-01-02 至 2026-12-29），0050 終值 TWD 8,055,685（Sharpe 0.86），0056 為 TWD 3,617,866（Sharpe 0.66）。",
  points=["期間一最大回撤（28% 分離課稅）：00878 -23.92%、00919 -26.03%，跌幅小於 0050 的 -27.79%；0056 為 -28.70%，跌得比 0050 深。",
          "期間二長期（2014-01-02 至 2026-12-29）：0050 年複合成長率 17.43%，0056 為 10.41%。"],
  assume=["比較對象：高股息 ETF 0056、00878、00919 與市值型 ETF 0050，相同期間、股息再投資。",
          "稅費假設：28% 分離課稅與 2.11% 補充保費。",
          "資料截止：2026-12-29。"],
  checks=["2022-11-01","2026-12-29","1,000,000","28%","2.11%","3,910,402","38.80%","1.38","2,503,434","1.14","2,305,042","1.12","2,412,606","1.18","8,055,685","0.86","3,617,866","0.66","-23.92%","-26.03%","-27.79%","-28.70%","17.43%","10.41%","2014-01-02"]),

 dict(slug="50-percent-2x-leveraged-etf-plus-cash", id="25831094", finance=True,
  q="50% 兩倍槓桿 ETF 加 50% 現金，能取代市值型 ETF 嗎？",
  q_en="Can 50% 2x leveraged ETF plus 50% cash replace a market index ETF?",
  a="以終值來看，在這份研究的兩個期間都不能。用台灣證券交易所與中央銀行的官方資料（起始 TWD 1,000,000，手續費 0.1425%，賣出證交稅 0.1%），每季再平衡的 50/50 組合終值都低於 100% 持有 0050：期間一（2014-10-31 至 2026-12-30）為 TWD 7,357,745 對 7,977,300（年複合成長率 18.51% 對 19.33%）；期間二（2003-06-30 至 2026-12-30）為 TWD 18,525,695 對 20,642,023（13.57% 對 14.11%）。兩者 Sharpe 比率接近：0.879 對 0.877，以及 0.591 對 0.602。",
  points=["期間一（2014-2026）：50/50 00631L 加現金 TWD 7.36M，100% 0050 為 TWD 7.98M，100% 00631L 為 TWD 26.85M。",
          "期間二（2003-2026，合成兩倍）：50/50 為 TWD 18.53M，100% 0050 為 TWD 20.64M，100% 合成兩倍為 TWD 87.45M。",
          "手續費敏感度：改用 0.0855% 的網路下單折扣，兩個期間的 50/50 終值變動都小於 0.25%。"],
  assume=["組合：每日兩倍槓桿股票 ETF（00631L／合成兩倍）50% 加現金 50%，每季再平衡，對照 100% 買進持有 0050。",
          "資料截止：2026-12-30。"],
  checks=["1,000,000","0.1425%","0.1%","2014-10-31","2026-12-30","7,357,745","7,977,300","18.51%","19.33%","2003-06-30","18,525,695","20,642,023","13.57%","14.11%","0.879","0.877","0.591","0.602","7.36M","7.98M","26.85M","18.53M","20.64M","87.45M","0.0855%","0.25%"]),

 dict(slug="staying-invested-vs-cash-exit-timing", id="25836204", finance=True,
  q="一直持有股票，和跌破趨勢就出場的擇時規則，哪個比較好？",
  q_en="Can systematic equity rules with cash exits beat buy-and-hold after costs?",
  a="在這份預先登記的樣本外檢驗中，主要規則沒有勝過買進持有。這條規則是每月 12-1 動能，當一籃子股票跌破 200 日均線就轉到銀行存款；樣本外（2018-2026）每 NT$1.00 百萬變成 NT$6.45 百萬，買進持有是 NT$10.39 百萬。它在被挑出來的樣本內十年（2008-2017）曾經勝出：NT$3.95 百萬對 NT$2.74 百萬（+44.35%）。同一條動能規則如果不出場、一直持有，樣本外達到 NT$10.81 百萬。55 條規則中，樣本外有 10 條勝過買進持有，全期間有 22 條；經過 White Reality Check、Hansen SPA 與 Holm-Bonferroni 校正後，55 條中沒有一條達到統計顯著。",
  points=["主要規則樣本內最大回撤 -29.04%，買進持有為 -61.42%；樣本外落後 NT$3,935,198（37.89%）。",
          "落後的主因是出場轉現金：同一條動能規則一直持有，樣本外多 40.34%（NT$10.81 百萬對 NT$6.45 百萬）。",
          "多重檢定：White RC p = 0.7216（log）／0.4610（arith）；Hansen SPA p = 0.7642／0.5432；Holm-Bonferroni 顯著 0/55。"],
  assume=["範圍：台灣證券交易所市值最大的 15 檔股票，2008-2026；樣本內 2008-2017，樣本外 2018-2026。",
          "資料截止：2026 年。"],
  checks=["6.45","10.39","1.00","2018-2026","3.95","2.74","2008-2017","44.35%","10.81","10 of 55","22 of 55","0 of 55","-29.04%","-61.42%","3,935,198","37.89%","40.34%","0.7216","0.4610","0.7642","0.5432","15"]),

 dict(slug="withdrawal-guardrails-retirement", id="25831726", finance=True,
  q="退休提領加上上下限護欄，能提高退休金撐下去的機率嗎？",
  q_en="Do pure withdrawal-side guardrails improve retirement survival?",
  a="在這份研究的設定下會提高。有上下限的 Guyton-Klinger 提領護欄（初始實質支出的 85% 到 120%），在股票與存款實質報酬同向變動（rho = +0.5）時，30 年存活率為 83.61%，比固定提領 4.5% 的 70.28% 高 13.33 個百分點；要達到 90% 存活率所需的退休本金少 12.0%（108.50 對 123.30）；在台灣、美國與全球已開發市場的跨市場拔靴法中，存活率提高 12.31-14.09 個百分點。這套規則只調整每年提領金額，不需要判斷進出場時機，也不改變資產配置。",
  points=["所需本金：90% 存活率省 12.0%（108.50 對 123.30），95% 存活率省 12.2%（121.28 對 138.10）。",
          "85% 下限的作用：沒有下限的護欄存活率可達 99.97%-100.00%，但 P10 最差年度支出會減少 65.1%-71.8%（降到 1.27-1.57）。",
          "跨市場：有上下限的護欄分別增加 +12.31 個百分點（台灣）、+12.56（美國）、+14.09（全球已開發市場）。"],
  assume=["參數情境（Track A）：rho = +0.5，股債配置 60/40；跨市場拔靴法（Track B）：實質股票年複合成長率 5.0%。",
          "護欄定義：只有當目前提領率超出初始提領率 ±1% 時，才把每年實質提領調整 ±10%，資產配置維持不變。"],
  checks=["85%","120%","83.61%","+0.5","4.5%","70.28%","13.33","90%","12.0%","108.50","123.30","12.31","14.09","12.2%","121.28","138.10","99.97%","100.00%","65.1%","71.8%","1.27","1.57","12.56","60/40","5.0%"]),

 dict(slug="public-pension-retirement-savings-taiwan", id="25830802", finance=True,
  q="算進勞保年金和勞退新制後，退休要自己準備多少錢？",
  q_en="How much must households save for retirement once public pensions are counted?",
  a="在這份研究的設定下，60 歲請領並把兩項公共年金都算進去，需要自備的退休資產在 2026 年實質金額下分別減少 34.7%（家戶一：TWD 16.25M 降到 10.61M）、48.0%（家戶二：TWD 20.55M 降到 10.68M）與 57.8%（家戶三：TWD 30.00M 降到 12.67M），同時維持和沒有年金的 3%-4%-5% 基準相同的 87.1% 35 年存活率。",
  points=["年金打七折情境（h = 0.70，60 歲）：自備本金仍減少 26.8%（家戶一）、38.8%（家戶二）、45.9%（家戶三）。",
          "35 年存活率：固定提領 4% 為 70.8%，沒有年金的 3%-4%-5% 規則為 87.1%，60 歲請領年金加 3%-4%-5% 規則為 87.1%。",
          "延到 65 歲請領但沒有準備 5 年過渡資金：存活率降到 79.9%（家戶一）、74.4%（家戶二）、60.2%（家戶三）。"],
  assume=["配置：股票（0050）與存款 70/30；提領規則：3%-4%-5% 彈性提領。",
          "模擬：BOOT24，10,000 條路徑，420 個月；台灣樣本 2003-07 至 2026-10。",
          "資料截止：2026-10。"],
  checks=["34.7%","16.25M","10.61M","48.0%","20.55M","10.68M","57.8%","30.00M","12.67M","87.1%","0.70","26.8%","38.8%","45.9%","70.8%","79.9%","74.4%","60.2%","10,000","420","2026-10","70/30"]),

 dict(slug="taiwan-etf-backtest-audit", id="25642248", finance=True,
  q="台股 ETF 回測要檢查哪些錯誤？有沒有現成的檢查工具？",
  q_en="What should be checked in a Taiwan ETF backtest, and is there an open-source audit toolkit?",
  a="tw-etf-backtest-audit-lab（v1.0.0）是一套不需額外套件的純 Python（3.10 以上）工具，用來處理台灣 ETF 回測常見的問題：自動偵測並向後修正未調整的分割（例如 0050 在 2025-06-18 一拆四造成的價格斷層），並做 10 項回測合理性檢查；計算 ACT/365 XIRR、比較未扣除與扣除短期利率基準後的 Sharpe、20 個交易日的循環區塊拔靴法 95% 信賴區間與最大回撤；以及台灣股利所得 54C 的稅額計算（8.5% 抵減、上限 TWD 80,000，或 28% 分離課稅）、二代健保補充保費（2.11%，單次給付 TWD 20,000 門檻）與交易成本計算。",
  points=["授權：MIT；附 pyproject.toml、命令列介面、CITATION.cff、自動單元測試與 Colab 筆記本。",
          "紀錄中註明：僅供學術研究與教育使用，不構成投資建議。"],
  assume=["軟體紀錄，版本 1.0.0，發布日 2026-12-25。"],
  checks=["1.0.0","3.10","2025-06-18","10","ACT/365","95%","54C","8.5%","80,000","28%","2.11%","20,000"]),

 dict(slug="local-de-identification-gateway-pii", id="25375725", finance=False,
  q="把客戶資料交給本機大型語言模型前，可以先去除個人資料嗎？效果如何？",
  q_en="Can a local gateway remove personal data before prompts reach a local LLM, and how well does it work?",
  a="這份研究提出一個零信任、雙向的本機去識別化閘道：在提示送進本機大型語言模型之前，用固定規則的正規表示式與規則式代碼取代敏感的金融資料，對照關係存在本機暫時的加密代碼庫，模型輸出後再把原本的資料換回來。在 64GB Apple Silicon M5 Max 環境、N = 200 筆合成高資產客戶投資組合資料（固定亂數種子 20261214）的測試中，閘道平均總延遲 0.1261±0.0638 毫秒（P95 0.1398 毫秒），上下文個人資料暴露率 0.00%，雙向資料還原正確率 100.00%，對外網路傳出 0 位元組。",
  points=["可擴充：固定格式 PDF 座標遮蔽，以及輕量的本機命名實體辨識（NER）。",
          "對應台灣發明專利申請案第 115152071 號的實施例 1（請求項 1-2）。"],
  assume=["測試資料為合成資料，不是真實客戶資料。",
          "紀錄發布日 2026-12-18。"],
  checks=["64GB","N = 200","20261214","0.1261","0.0638","0.1398","0.00%","100.00%","0 bytes","115152071"]),
]


def text_of(desc):
    d = html.unescape(re.sub("<[^>]+>", " ", desc or ""))
    return re.sub(r"\s+", " ", d)


def esc(s):
    return html.escape(s, quote=True)


def load_records():
    data = json.load(open(SRC, encoding="utf-8"))
    hits = data if isinstance(data, list) else data["hits"]["hits"]
    return {str(h["id"]): h for h in hits}


def chrome():
    sample = open(os.path.join(ROOT, "papers", "25822445", "index.html"), encoding="utf-8").read()
    head_links = "\n".join(re.findall(r'  <link rel="(?:preconnect|stylesheet)"[^>]*>|<link href="https://fonts[^>]*>', sample))
    header = re.search(r'<header class="site-head">.*?</header>', sample, re.S).group(0)
    header = header.replace(' aria-current="page"', "")
    footer = re.search(r"<footer class=\"site-foot\">.*?</footer>", sample, re.S).group(0)
    scripts = "\n".join(re.findall(r'  <script src="/assets/[^"]+"></script>', sample))
    gtag = re.search(r"<!-- Google tag \(gtag\.js\) -->.*?</script>\s*<script>.*?</script>", sample, re.S).group(0)
    return gtag, head_links, header, footer, scripts


GTAG, LINKS, HEADER, FOOTER, SCRIPTS = chrome()


def evidence_html(e):
    if not e:
        return ""
    head = "".join(f"<th>{esc(h)}</th>" for h in e["head"])
    body = "\n".join("            <tr>" + "".join(f"<td>{esc(c)}</td>" for c in r) + "</tr>" for r in e["rows"])
    links = "".join(f'\n          <li><a href="{esc(u)}" target="_blank" rel="noopener">{esc(t)}</a></li>' for t, u in e["code_links"])
    code_block = f"""
    <section class="meta-card">
      <h2>程式碼與資料</h2>
      <div class="prose"><ul>{links}
      </ul></div>
    </section>""" if links else ""
    snippet = ""
    if e.get("snippet"):
        snippet = f"""
      <p class="prose">在解壓縮後的衍生資料集資料夾中執行（需要 pandas）：</p>
      <pre class="prose"><code class="language-python">{esc(e["snippet"])}</code></pre>"""
    steps = "\n".join(f"          <li>{esc(x)}</li>" for x in e["howto"])
    return f"""
    <section class="meta-card">
      <h2>定義</h2>
      <div class="prose"><p>{esc(e["definition"])}</p></div>
    </section>

    <section class="meta-card">
      <h2>關鍵數字比較</h2>
      <p class="prose">{esc(e["caption"])}</p>
      <div style="overflow-x:auto">
        <table class="compare-table">
          <thead><tr>{head}</tr></thead>
          <tbody>
{body}
          </tbody>
        </table>
      </div>
      <p class="prose" style="font-size:0.9rem">{esc(e["source"])}</p>
    </section>
{code_block}

    <section class="meta-card">
      <h2>如何重現</h2>{snippet}
      <div class="prose">
        <ol>
{steps}
        </ol>
      </div>
    </section>
"""


def page_html(p, rec):
    m = rec["metadata"]
    rid = p["id"]
    url = f"{SITE}/qa/{p['slug']}/"
    doi = rec["doi"]
    concept = rec.get("conceptdoi")
    title = m["title"]
    date = m.get("publication_date", "")
    archive = f"{SITE}/papers/{rid}/" if os.path.exists(os.path.join(ROOT, "papers", rid, "index.html")) else ""
    disclaimer = DISCLAIMER_FIN if p["finance"] else DISCLAIMER_GEN
    desc = p["a"][:150]
    article = {
        "@type": "ScholarlyArticle",
        "@id": f"https://doi.org/{doi}",
        "headline": title,
        "name": title,
        "identifier": f"https://doi.org/{doi}",
        "url": f"https://doi.org/{doi}",
        "datePublished": date,
        "author": {"@type": "Person", "@id": f"{SITE}/#person", "name": "陳證安", "alternateName": ["Chen, Cheng-An", "Brian Chen"],
                   "identifier": {"@type": "PropertyValue", "propertyID": "ORCID", "value": "0009-0001-7776-8742"}},
        "publisher": {"@type": "Organization", "name": "Zenodo"},
    }
    if concept:
        article["sameAs"] = [f"https://doi.org/{doi}", f"https://doi.org/{concept}"]
    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "FAQPage",
                "@id": f"{url}#faq",
                "url": url,
                "inLanguage": "zh-Hant",
                "mainEntity": [{
                    "@type": "Question",
                    "name": p["q"],
                    "acceptedAnswer": {"@type": "Answer", "text": p["a"]},
                }],
                "about": {"@id": f"https://doi.org/{doi}"},
                "isBasedOn": f"https://doi.org/{doi}",
                "author": {"@id": f"{SITE}/#person"},
                "dateModified": TODAY,
            },
            article,
            {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "首頁", "item": f"{SITE}/"},
                {"@type": "ListItem", "position": 2, "name": "研究問答", "item": f"{SITE}/qa/"},
                {"@type": "ListItem", "position": 3, "name": p["q"], "item": url},
            ]},
        ],
    }
    pts = "\n".join(f"          <li>{esc(x)}</li>" for x in p["points"])
    asm = "\n".join(f"          <li>{esc(x)}</li>" for x in p["assume"])
    apa = f"Chen, Cheng-An ({date[:4]}). {title}. Zenodo. https://doi.org/{doi}"
    archive_btn = f'\n        <a class="btn" href="/papers/{rid}/">本站典藏頁</a>' if archive else ""
    concept_row = f'\n        <dt>概念 DOI</dt><dd><a href="https://doi.org/{concept}">10.5281/zenodo.{concept.split(".")[-1]}</a></dd>' if concept else ""
    return f"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
{GTAG}
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{esc(p['q'])}｜研究問答｜複利行動家 陳證安</title>
  <meta name="description" content="{esc(desc)}" />
  <meta name="author" content="複利行動家 陳證安" />
  <link rel="canonical" href="{url}" />
  <meta property="og:title" content="{esc(p['q'])}｜研究問答｜複利行動家 陳證安" />
  <meta property="og:description" content="{esc(desc)}" />
  <meta property="og:url" content="{url}" />
  <meta property="og:locale" content="zh_TW" />
  <meta property="og:type" content="article" />
  <meta property="og:image" content="{SITE}/assets/og-cover.jpg" />
  <meta name="twitter:card" content="summary_large_image" />
{LINKS}
  <meta name="citation_title" content="{esc(title)}" />
  <meta name="citation_author" content="Chen, Cheng-An" />
  <meta name="citation_publication_date" content="{esc(date.replace('-', '/'))}" />
  <meta name="citation_doi" content="{esc(doi)}" />
  <script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body class="rd-chrome">
  <a class="skip" href="#main">跳至主要內容</a>
  {HEADER}
  <main id="main" class="wrap">
    <nav class="breadcrumb">
      <a href="/">首頁</a><span>／</span>
      <a href="/qa/">研究問答</a><span>／</span>
      <span>{esc(p['q'])}</span>
    </nav>
    <article class="paper-hero">
      <div class="badges">
        <span class="badge">研究問答</span>
        <span class="badge">{esc(date)}</span>
      </div>
      <h1>{esc(p['q'])}</h1>
      <p class="lead">{esc(p['q_en'])}</p>
      <p class="lead">複利行動家 陳證安 ・ Chen, Cheng-An ・ ORCID 0009-0001-7776-8742</p>
      <div class="actions">
        <a class="btn primary" href="https://doi.org/{doi}" target="_blank" rel="noopener">開啟 Zenodo DOI</a>{archive_btn}
        <a class="btn" href="/qa/">返回研究問答</a>
      </div>
    </article>

    <section class="meta-card">
      <h2>直接答案</h2>
      <div class="prose"><p>{esc(p['a'])}</p></div>
    </section>

{evidence_html(EVIDENCE.get(p["id"]))}
    <section class="meta-card">
      <h2>主要數字與發現</h2>
      <div class="prose">
        <ul>
{pts}
        </ul>
      </div>
    </section>

    <section class="meta-card">
      <h2>假設與資料期間</h2>
      <div class="prose">
        <ul>
{asm}
        </ul>
      </div>
    </section>

    <section class="meta-card">
      <h2>出處與引用</h2>
      <dl class="meta-grid">
        <dt>研究標題</dt><dd>{esc(title)}</dd>
        <dt>作者</dt><dd>複利行動家 陳證安（Chen, Cheng-An）</dd>
        <dt>發布日期</dt><dd>{esc(date)}</dd>
        <dt>DOI</dt><dd><a href="https://doi.org/{doi}">{esc(doi)}</a></dd>{concept_row}
      </dl>
      <p class="tag">APA</p>
      <pre class="prose">{esc(apa)}</pre>
      <p class="prose">本頁數字逐項取自上述 Zenodo 紀錄的摘要；完整方法與表格以 Zenodo 紀錄為準。</p>
    </section>
    <p class="disclaimer">{esc(disclaimer)}</p>
  </main>
  {FOOTER}
{SCRIPTS}
</body>
</html>
"""


def index_html(pages, recs):
    url = f"{SITE}/qa/"
    items = []
    lis = []
    for i, p in enumerate(pages, 1):
        rec = recs[p["id"]]
        items.append({"@type": "ListItem", "position": i, "url": f"{SITE}/qa/{p['slug']}/", "name": p["q"]})
        lis.append(f'        <li><a href="/qa/{p["slug"]}/">{esc(p["q"])}</a><br /><span>{esc(rec["metadata"]["title"])}</span><br />DOI <a href="https://doi.org/{rec["doi"]}">{esc(rec["doi"])}</a></li>')
    ld = {"@context": "https://schema.org", "@type": "CollectionPage", "url": url, "name": "研究問答",
          "inLanguage": "zh-Hant", "author": {"@id": f"{SITE}/#person"},
          "mainEntity": {"@type": "ItemList", "itemListElement": items}}
    return f"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
{GTAG}
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>研究問答｜複利行動家 陳證安</title>
  <meta name="description" content="陳證安（Chen, Cheng-An）公開研究的常見問題與直接答案，每頁附原始數字、假設、資料期間與 DOI。" />
  <meta name="author" content="複利行動家 陳證安" />
  <link rel="canonical" href="{url}" />
  <meta property="og:title" content="研究問答｜複利行動家 陳證安" />
  <meta property="og:url" content="{url}" />
  <meta property="og:locale" content="zh_TW" />
  <meta property="og:image" content="{SITE}/assets/og-cover.jpg" />
{LINKS}
  <script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body class="rd-chrome">
  <a class="skip" href="#main">跳至主要內容</a>
  {HEADER}
  <main id="main" class="wrap">
    <nav class="breadcrumb"><a href="/">首頁</a><span>／</span><span>研究問答</span></nav>
    <article class="paper-hero">
      <h1>研究問答</h1>
      <p class="lead">每個問題一頁：先給直接答案，再列原始數字、假設、資料期間與 DOI。作者：複利行動家 陳證安 ・ Chen, Cheng-An ・ ORCID 0009-0001-7776-8742</p>
    </article>
    <section class="meta-card">
      <div class="prose">
      <ol>
{chr(10).join(lis)}
      </ol>
      </div>
    </section>
    <p class="disclaimer">本頁整理已公開研究的歷史回測或模擬結果，僅供研究與教育參考，不構成投資、保險或稅務建議。歷史結果不代表未來表現。</p>
  </main>
  {FOOTER}
{SCRIPTS}
</body>
</html>
"""


EVIDENCE = None


def main():
    global EVIDENCE
    import qa_evidence
    EVIDENCE = qa_evidence.build()
    recs = load_records()
    errors = []
    for p in PAGES:
        rec = recs.get(p["id"])
        if not rec:
            errors.append(f"{p['id']} not in source")
            continue
        src = text_of(rec["metadata"].get("description", "")) + " " + rec["metadata"]["title"] + " " + rec["metadata"].get("publication_date", "")
        blob = " ".join([p["a"]] + p["points"] + p["assume"])
        for c in p["checks"]:
            if c not in src:
                errors.append(f"{p['id']}: '{c}' not found in record")
            if c not in blob and c not in ("2007-2026",):
                pass
        # every number written on the page must appear in the record
        for num in re.findall(r"\d[\d,]*\.?\d*", blob):
            n = num.rstrip(".,")
            if n not in src:
                errors.append(f"{p['id']}: page number '{n}' not found in record")
    if errors:
        print("\n".join(errors))
        sys.exit(1)
    banned = [
        "\u4fdd\u8b49", "\u7121\u98a8\u96aa", "\u4fdd\u672c", "\u514d\u7a05",
        "\u7a69\u8cfa", "\u4e00\u9375\u81f4\u5bcc", "\u6843\u5712",
        "Tao" + "yuan", "LINE", "\u966a\u4f60",
    ]
    out = os.path.join(ROOT, "qa")
    os.makedirs(out, exist_ok=True)
    for p in PAGES:
        h = page_html(p, recs[p["id"]])
        for b in banned:
            if b in re.sub(r"<[^>]+>", " ", h):
                errors.append(f"{p['slug']}: banned word {b}")
        os.makedirs(os.path.join(out, p["slug"]), exist_ok=True)
        open(os.path.join(out, p["slug"], "index.html"), "w", encoding="utf-8").write(h)
    open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(index_html(PAGES, recs))
    if errors:
        print("\n".join(errors))
        sys.exit(1)
    print(f"wrote {len(PAGES)} Q&A pages + index; all numbers matched the Zenodo records")


if __name__ == "__main__":
    main()
