using System.Data;                                                              // CommandType
using Dapper;                                                                   // QueryAsync
using Microsoft.Data.SqlClient;                                                 // SqlConnection
using Microsoft.Extensions.Configuration;                                       // IConfiguration
using VelocityAccVoucher.Application.Interfaces.AccountsFinance.AccVoucher;     // IAccVoucherRepository
using VelocityAccVoucher.Domain.Entities.AccountsFinance.AccVoucher;            // AccVoucherLine

namespace VelocityAccVoucher.Infrastructure.Persistence.AccountsFinance.AccVoucher;

public sealed class AccVoucherRepository : IAccVoucherRepository
{
    private readonly string _connectionString;                  // From appsettings.json -> ConnectionStrings

    public AccVoucherRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("AccVoucherConnection")
            ?? throw new InvalidOperationException("Connection string 'AccVoucherConnection' is missing.");   // Fail early with a clear message
    }

    public async Task<List<AccVoucherLine>> GetAccVoucherAsync(string comcod, string vouno, CancellationToken cancellationToken = default)
    {
        await using var con = new SqlConnection(_connectionString);   // Closed automatically at the end of the method

        var rows = await con.QueryAsync<AccVoucherLine>(new CommandDefinition(
            "dbo.sp_get_accvoucher_info",                       // Stored procedure
            new { comcod, vouno },                              // SP parameters
            commandType: CommandType.StoredProcedure,
            cancellationToken: cancellationToken));

        return rows.ToList();                                   // Dapper opens the connection on first use
    }
}
