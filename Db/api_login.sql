-- Least-privilege login for the API: it may only EXECUTE the one stored procedure.
USE master;
GO
IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'accvoucher_api')
    CREATE LOGIN accvoucher_api WITH PASSWORD = N'CHANGE_ME_Strong#Pass1';   -- CHANGE the password
GO
USE AccVoucherInf;
GO
IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'accvoucher_api')
    CREATE USER accvoucher_api FOR LOGIN accvoucher_api;                     -- Map the login into this database
GO
GRANT EXECUTE ON dbo.sp_get_accvoucher_info TO accvoucher_api;               -- Only permission it gets
GO