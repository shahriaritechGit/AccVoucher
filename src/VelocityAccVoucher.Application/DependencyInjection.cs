using Microsoft.Extensions.DependencyInjection;                               // IServiceCollection
using VelocityAccVoucher.Application.Services.AccountsFinance.AccVoucher;     // AccVoucherService

namespace VelocityAccVoucher.Application;

public static class DependencyInjection
{
    // Called once from Program.cs
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<AccVoucherService>();                // One instance per HTTP request
        return services;
    }
}
