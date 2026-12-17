using VelocityAccVoucher.Domain.Entities.AccountsFinance.AccVoucher;   // AccVoucherLine
using VelocityLib.DTOs.AccountsFinance.AccVoucher;                     // DtoAccVoucherList

namespace VelocityAccVoucher.Application.Interfaces.AccountsFinance.AccVoucher;

// Application says WHAT it needs; Infrastructure decides HOW (SQL)
public interface IAccVoucherRepository
{
    // All lines of one voucher; empty list when the voucher does not exist
    Task<List<AccVoucherLine>> GetAccVoucherAsync(string comcod, string vouno, CancellationToken cancellationToken = default);
    Task<List<DtoAccVoucherList>> GetAccVoucherListAsync(string comcod, CancellationToken cancellationToken = default);
}
