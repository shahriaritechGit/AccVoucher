-- Sample data that reproduces the "Bank Deposit" voucher from AccountsVoucher_20261210175712.pdf
USE AccVoucherInf;
GO

DECLARE @comcod NVARCHAR(20) = N'1001';        -- CHANGE: must equal the comcod of the logged-in user in the Web app

IF NOT EXISTS (SELECT 1 FROM dbo.voucher_type WHERE voucher_type_code = N'BC')
    INSERT dbo.voucher_type VALUES (N'BC', N'Bank Deposit');                       -- Report title

IF NOT EXISTS (SELECT 1 FROM dbo.acc_project WHERE comcod = @comcod AND project_code = N'P001')
    INSERT dbo.acc_project VALUES (@comcod, N'P001', N'iTV Prime');                -- Project

IF NOT EXISTS (SELECT 1 FROM dbo.acc_code_book WHERE comcod = @comcod AND acccode = N'180010010001')
    INSERT dbo.acc_code_book VALUES (@comcod, N'180010010001', N'AR - iTV Prime');
IF NOT EXISTS (SELECT 1 FROM dbo.acc_code_book WHERE comcod = @comcod AND acccode = N'190020010007')
    INSERT dbo.acc_code_book VALUES (@comcod, N'190020010007', N'Standard Bank Ltd CD A/C-4142');

IF NOT EXISTS (SELECT 1 FROM dbo.res_code_inf WHERE comcod = @comcod AND rescode = N'500100110005')
    INSERT dbo.res_code_inf VALUES (@comcod, N'500100110005', N'01F APRT. E-1 {Rezaul Karim}');

IF NOT EXISTS (SELECT 1 FROM dbo.acc_voucher_master WHERE comcod = @comcod AND voucher_number = N'BC202612000001')
BEGIN
    INSERT dbo.acc_voucher_master
        (comcod, voucher_number, voucher_date, voucher_type_code, received_from, chequeno, cheque_date,
         received_bank, deposit_bank_cash, project_code, ref_no, narration, createdby)
    VALUES
        (@comcod, N'BC202612000001', '2026-12-01', N'BC', N'01F APRT. E-1', N'sfsfsfs', '2026-10-05',
         N',Agrani Bank,City Bank PLC', N'Standard Bank Ltd CD A/C-4142', N'P001', N'', N'Collection Confirmation', N'iTech Velocity');

    DECLARE @vouid INT = SCOPE_IDENTITY();     -- Id SQL Server just generated for the header

    INSERT dbo.acc_voucher_detail (comcod, vouid, line_no, acccode, rescode, unit, qty, rate, dramt, cramt)
    VALUES
        (@comcod, @vouid, 1, N'180010010001', N'500100110005', N'SFT', 0, 0, 0,        10000),   -- Credit line (receivable)
        (@comcod, @vouid, 2, N'190020010007', NULL,            NULL,  0, 0, 10000,    0);       -- Debit line (bank)
END
GO
