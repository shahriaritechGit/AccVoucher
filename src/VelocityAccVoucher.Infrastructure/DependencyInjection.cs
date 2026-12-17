using Microsoft.Extensions.DependencyInjection;                                 // IServiceCollection
using VelocityAccVoucher.Application.Interfaces.AccountsFinance.AccVoucher;     // IAccVoucherRepository
using VelocityAccVoucher.Infrastructure.Persistence.AccountsFinance.AccVoucher; // AccVoucherRepository

namespace VelocityAccVoucher.Infrastructure;

public static class DependencyInjection
{
    // Called once from Program.cs
    public static IServiceCollection AddInfrastructure(this IServiceCollection services)
    {
        Dapper.DefaultTypeMap.MatchNamesWithUnderscores = true;     // voucher_number (SQL column) -> VoucherNumber (property)

        services.AddScoped<IAccVoucherRepository, AccVoucherRepository>();   // Interface (Application) -> implementation (Infrastructure)
        return services;
    }
}
