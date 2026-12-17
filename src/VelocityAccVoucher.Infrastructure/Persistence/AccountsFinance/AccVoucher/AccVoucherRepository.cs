using System.Data;                                                              
using Dapper;                                                                   // QueryAsync
using Microsoft.Data.SqlClient;                                                 // SqlConnection
using Microsoft.Extensions.Configuration;                                       // IConfiguration
using VelocityAccVoucher.Application.Interfaces.AccountsFinance.AccVoucher;    
using VelocityAccVoucher.Domain.Entities.AccountsFinance.AccVoucher;
using VelocityLib.DTOs.AccountsFinance.AccVoucher;
namespace VelocityAccVoucher.Infrastructure.Persistence.AccountsFinance.AccVoucher;

public sealed class AccVoucherRepository : IAccVoucherRepository
{
    private readonly string _connectionString;

    public AccVoucherRepository(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("AccVoucherConnection")
            ?? throw new InvalidOperationException("Connection string 'AccVoucherConnection' is missing.");   
    }

    public async Task<List<AccVoucherLine>> GetAccVoucherAsync(string comcod, string vouno, CancellationToken cancellationToken = default)
    {
        await using var con = new SqlConnection(_connectionString);   

        var rows = await con.QueryAsync<AccVoucherLine>(new CommandDefinition(
            "dbo.sp_get_accvoucher_info",                      
            new { comcod, vouno },                              
            commandType: CommandType.StoredProcedure,
            cancellationToken: cancellationToken));

        return rows.ToList();                                   
    }

    public async Task<List<DtoAccVoucherList>> GetAccVoucherListAsync(string comcod, CancellationToken cancellationToken = default)
    {
        await using var con = new SqlConnection(_connectionString);   

        var rows = await con.QueryAsync<DtoAccVoucherList>(new CommandDefinition(
            "dbo.sp_get_accvoucher_list",                       
            new { comcod },                                     
            commandType: CommandType.StoredProcedure,
            cancellationToken: cancellationToken));

        return rows.ToList();
    }
}
