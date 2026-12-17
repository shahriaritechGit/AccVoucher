# VelocityAccVoucher (standalone)

Flow: SQL stored procedure -> API (Clean Architecture) -> Web page shows the data -> Preview / PDF / Excel / Word builds the RDLC report in the Web project.

```
VelocityWeb --HTTP--> Api --> Application --> Domain
                      Infrastructure --> Application --> Domain   (Infrastructure runs the stored procedure)
VelocityLib = shared contracts (DtoAccVoucher, ApiResponse)
```

## Run
1. SSMS: run Db/01 -> 02 (set @comcod) -> 03 -> 05 (optional) on your LocalDB instance.
2. Check the connection string in src/VelocityAccVoucher.Api/appsettings.json.
3. Visual Studio: Solution -> Configure Startup Projects -> Multiple -> Api (first) + VelocityWeb, then F5.
4. Web opens http://localhost:5200/accounts-voucher-report, search BC202612000001. Simulation:Comcod in src/VelocityWeb/appsettings.json must equal @comcod of the SQL scripts.

Test the API alone: http://localhost:5100/Accounts/get-accvoucher-info?comcod=1001&vouno=BC202612000001

## Files
| Path | Purpose |
|---|---|
| `Db/01_schema.sql` | Creates database AccVoucherInf + 6 tables |
| `Db/02_seed.sql` | The voucher from your PDF (set @comcod) |
| `Db/03_sp_get_accvoucher_info.sql` | Stored procedure: returns the voucher lines |
| `Db/05_dummy_data.sql` | 5 extra test vouchers (optional) |
| `VelocityAccVoucher.sln` | Open in Visual Studio |
| `src/VelocityAccVoucher.Api/Controllers/AccountsController.cs` | GET Accounts/get-accvoucher-info |
| `src/VelocityAccVoucher.Api/Program.cs` | API startup (5 lines) |
| `src/VelocityAccVoucher.Api/Properties/launchSettings.json` | API on http://localhost:5100 |
| `src/VelocityAccVoucher.Api/VelocityAccVoucher.Api.csproj` | Project file |
| `src/VelocityAccVoucher.Api/appsettings.json` | Connection string (edit this) |
| `src/VelocityAccVoucher.Application/DependencyInjection.cs` | Registers the service |
| `src/VelocityAccVoucher.Application/Interfaces/AccountsFinance/AccVoucher/IAccVoucherRepository.cs` | What the service needs from the database |
| `src/VelocityAccVoucher.Application/Services/AccountsFinance/AccVoucher/AccVoucherService.cs` | Validate, load, entity -> DtoAccVoucher |
| `src/VelocityAccVoucher.Application/VelocityAccVoucher.Application.csproj` | Project file |
| `src/VelocityAccVoucher.Domain/Entities/AccountsFinance/AccVoucher/AccVoucherLine.cs` | Entity (Dapper fills it from the SP) |
| `src/VelocityAccVoucher.Domain/VelocityAccVoucher.Domain.csproj` | Project file |
| `src/VelocityAccVoucher.Infrastructure/DependencyInjection.cs` | Registers the repository |
| `src/VelocityAccVoucher.Infrastructure/Persistence/AccountsFinance/AccVoucher/AccVoucherRepository.cs` | Dapper + stored procedure |
| `src/VelocityAccVoucher.Infrastructure/VelocityAccVoucher.Infrastructure.csproj` | Project file |
| `src/VelocityLib/DTOs/AccountsFinance/AccVoucher/DtoAccVoucher.cs` | Contract: one voucher line (snake_case, same as RDLC fields) |
| `src/VelocityLib/DTOs/Common/ApiResponse.cs` | Success/Message/Data envelope (API writes, Web reads) |
| `src/VelocityLib/DTOs/SystemConfig/CompanyInfo/DtoCompanyInfo.cs` | Company name/address/logo for the report header |
| `src/VelocityLib/VelocityLib.csproj` | Project file |
| `src/VelocityWeb/Pages/Modules/AccountsFinance/AccVoucher/AccVoucher.cshtml` | Page (route /accounts-voucher-report) |
| `src/VelocityWeb/Pages/Modules/AccountsFinance/AccVoucher/AccVoucher.cshtml.cs` | AccVoucherModel: show data (Voucher) + build report (DownloadAccVoucher) |
| `src/VelocityWeb/Pages/Shared/_ExportActionButtons.cshtml` | Preview / PDF / Excel / Word buttons |
| `src/VelocityWeb/Pages/Shared/_Layout.cshtml` | Bootstrap/jQuery/Swal + AjaxService setup |
| `src/VelocityWeb/Pages/_ViewImports.cshtml` | Razor imports |
| `src/VelocityWeb/Pages/_ViewStart.cshtml` | Sets the layout |
| `src/VelocityWeb/Program.cs` | Web startup |
| `src/VelocityWeb/Properties/launchSettings.json` | Web on http://localhost:5200 |
| `src/VelocityWeb/Reports/AccountsFinance/RptAccVoucher.rdlc` | The report layout |
| `src/VelocityWeb/Services/Authentication/UserAuthService.cs` | Simulated user from appsettings |
| `src/VelocityWeb/Services/Enum/ApplicationDefaultSettings.cs` | Footer signature text |
| `src/VelocityWeb/Services/Extension/ApiClientService.cs` | GetAsync to the API |
| `src/VelocityWeb/Services/Helper/AmountInWordsHelper.cs` | 1000 -> One Thousand Taka Only |
| `src/VelocityWeb/Services/Helper/ReportHelper.cs` | Bytes -> file response |
| `src/VelocityWeb/Services/Helper/ReportServices.cs` | RDLC -> PDF/Excel/Word bytes |
| `src/VelocityWeb/Services/Helper/UserAgentService.cs` | Print Source footer text |
| `src/VelocityWeb/VelocityWeb.csproj` | Project file |
| `src/VelocityWeb/appsettings.json` | API BaseUrl + simulated user/company (edit this) |
| `src/VelocityWeb/wwwroot/assets/images/Shared/company-logo.png` | Placeholder logo, replace with yours |
| `src/VelocityWeb/wwwroot/css/site.css` | PROVIDED FILE, unchanged |
| `src/VelocityWeb/wwwroot/js/AjaxService.js` | PROVIDED FILE, unchanged |
| `src/VelocityWeb/wwwroot/js/AlertService.js` | Defines showFallbackAlert (AjaxService calls it but never defines it) |
| `src/VelocityWeb/wwwroot/js/utils.js` | PROVIDED FILE, unchanged |
| `src/VelocityWeb/wwwroot/modules/AccountsFinance/AccVoucher/AccVoucher.js` | Page script, callPageHandler only |
