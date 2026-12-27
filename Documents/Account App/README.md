# 小店賬房

香港小型公司會計 APP。冇固定會計文員都可以記錄收支、開發票、月結對賬、睇損益表同資產負債表、接收法定提醒，同埋問賬目問題。

## 本機啟動

1. 喺 Supabase 專案準備以下設定：
   - Project URL
   - Publishable / anon key
   - Secret / service role key（只放伺服器，唔好放前端）
   - Authentication → Providers → Email 已開啟
   - 如要用電郵密碼直接登入，可關閉 Confirm email，或者由管理員建立已確認帳戶
   - Authentication → URL Configuration：Site URL 設做 `http://localhost:3001`
   - Redirect URLs 加上 `http://localhost:3001/api/auth/callback` 同 `http://localhost:3001/reset-password`
   - 忘記密碼會寄重設電郵；如收唔到，檢查 Authentication 電郵設定
2. 複製 `.env.example` 做 `.env`，填上 Supabase 同 OpenRouter 金鑰。而家免費 Supabase 專案數量已滿，會計資料表放喺現有專案，但同其他應用分開，並用公司成員權限隔離。
3. 資料庫結構已寫喺 `supabase/migrations/20261226_accounting_schema.sql`。
4. 安裝同啟動：

```bash
npm install
npm run dev
```

打開 `http://localhost:3001`。

## 注意

- 呢個系統做管理賬同提醒，唔會代交 BIR51，亦唔提供稅務意見。
- 香港有限公司報稅通常仍要準備財務報表；需要法定審計時要交執業會計師。
- 所有限期以稅務局、公司註冊處、積金局最新通知為準。
