USE AccVoucherInf;
GO
-- Dropdown data: newest first, only vouchers that have lines (so every option can be printed)
CREATE OR ALTER PROCEDURE dbo.sp_get_accvoucher_list
    @comcod NVARCHAR(20)                      -- Company code
AS
BEGIN
    SET NOCOUNT ON;                           -- No "rows affected" messages

    SELECT
        m.voucher_number                  AS voucher_number,      -- Option value
        m.voucher_date                    AS voucher_date,        -- Shown in option text
        vt.voucher_type_desc              AS voucher_type_desc,   -- Shown in option text
        ISNULL(m.received_from, N'')      AS received_from        -- Shown in option text
    FROM dbo.acc_voucher_master m
    JOIN dbo.voucher_type vt ON vt.voucher_type_code = m.voucher_type_code
    WHERE m.comcod = @comcod
      AND EXISTS (SELECT 1 FROM dbo.acc_voucher_detail d WHERE d.comcod = m.comcod AND d.vouid = m.vouid)
    ORDER BY m.voucher_date DESC, m.voucher_number DESC;
END
GO

USE AccVoucherInf;
GO
DROP PROCEDURE IF EXISTS dbo.sp_get_accvoucher_list;   -- No longer needed



