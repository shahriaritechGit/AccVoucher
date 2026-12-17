USE AccVoucherInf;
GO
CREATE OR ALTER PROCEDURE dbo.sp_get_accvoucher_info
    @comcod NVARCHAR(20),                     -- Company code
    @vouno  NVARCHAR(30)                      -- Voucher number, e.g. BC202612000001
AS
BEGIN
    SET NOCOUNT ON;                           -- Don't send "rows affected" messages

    -- Column names = AccVoucherLine property names without underscores (Dapper maps them by name)
    SELECT
        m.comcod                          AS comcod,
        m.vouid                           AS vouid,
        m.voucher_number                  AS voucher_number,
        m.voucher_date                    AS voucher_date,
        vt.voucher_type_desc              AS voucher_type_desc,
        ISNULL(m.received_from, N'')      AS received_from,
        ISNULL(m.chequeno, N'')           AS chequeno,
        m.cheque_date                     AS cheque_date,          -- stays NULL when empty
        ISNULL(m.received_bank, N'')      AS received_bank,
        ISNULL(m.deposit_bank_cash, N'')  AS deposit_bank_cash,
        ISNULL(p.project_name, N'')       AS project_name,
        ISNULL(m.ref_no, N'')             AS ref_no,
        ISNULL(m.narration, N'')          AS narration,
        m.createdby                       AS createdby,
        d.line_no                         AS line_no,
        d.acccode                         AS acccode,
        ISNULL(a.accdesc, N'')            AS accdesc,
        ISNULL(d.rescode, N'')            AS rescode,
        ISNULL(r.resdesc, N'')            AS resdesc,
        ISNULL(d.unit, N'')               AS unit,
        d.qty                             AS qty,
        d.rate                            AS rate,
        d.dramt                           AS dramt,
        d.cramt                           AS cramt
    FROM dbo.acc_voucher_master m
    JOIN dbo.voucher_type vt ON vt.voucher_type_code = m.voucher_type_code
    JOIN dbo.acc_voucher_detail d ON d.comcod = m.comcod AND d.vouid = m.vouid
    LEFT JOIN dbo.acc_project p   ON p.comcod = m.comcod AND p.project_code = m.project_code
    LEFT JOIN dbo.acc_code_book a ON a.comcod = d.comcod AND a.acccode = d.acccode
    LEFT JOIN dbo.res_code_inf r  ON r.comcod = d.comcod AND r.rescode = d.rescode
    WHERE m.comcod = @comcod
      AND m.voucher_number = @vouno
    ORDER BY d.line_no;
END
GO
