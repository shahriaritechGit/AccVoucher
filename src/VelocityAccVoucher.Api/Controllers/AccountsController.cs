using Microsoft.AspNetCore.Mvc;                                                 // ControllerBase, [HttpGet]
using VelocityAccVoucher.Application.Services.AccountsFinance.AccVoucher;       // AccVoucherService

namespace VelocityAccVoucher.Api.Controllers;

[ApiController]
[Route("Accounts")]                                         // One controller per module: Accounts/get-accvoucher-info
public class AccountsController(AccVoucherService accVoucherService) : ControllerBase   // Service injected via primary constructor
{
    // GET /Accounts/get-accvoucher-info?comcod=1001&vouno=BC202612000001
    [HttpGet("get-accvoucher-info")]
    public async Task<IActionResult> GetAccVoucherInfo([FromQuery] string? comcod, [FromQuery] string? vouno, CancellationToken cancellationToken)
        => Ok(await accVoucherService.GetAccVoucherInfoAsync(comcod, vouno, cancellationToken));   // Success / Message / Data envelope

    [HttpGet("get-accvoucher-list")]
    public async Task<IActionResult> GetAccVoucherList([FromQuery] string? comcod, CancellationToken cancellationToken)
        => Ok(await accVoucherService.GetAccVoucherListAsync(comcod, cancellationToken));
}
