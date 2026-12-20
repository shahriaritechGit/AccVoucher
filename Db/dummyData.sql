-- Extra dummy vouchers for testing the report (decimals, no-cheque, long narration, multi-page, error case).
-- Safe to run more than once: every block checks IF NOT EXISTS first.
-- Run AFTER 01..03 (and after 02_seed.sql, because it reuses the base accounts and project).
USE AccVoucherInf;
GO

DECLARE @comcod NVARCHAR(20) = N'1001';        -- CHANGE: must equal the comcod used in 02_seed.sql / the Web login
DECLARE @vouid  INT;                           -- Re-used to hold the id of each voucher header we insert

-- ───────── Master data used by the dummy vouchers ─────────
IF NOT EXISTS (SELECT 1 FROM dbo.voucher_type WHERE voucher_type_code = N'CR')
    INSERT dbo.voucher_type VALUES (N'CR', N'Cash Receipt');                       -- New type for cash vouchers

IF NOT EXISTS (SELECT 1 FROM dbo.acc_project WHERE comcod = @comcod AND project_code = N'P002')
    INSERT dbo.acc_project VALUES (@comcod, N'P002', N'Green Valley Tower');
IF NOT EXISTS (SELECT 1 FROM dbo.acc_project WHERE comcod = @comcod AND project_code = N'P003')
    INSERT dbo.acc_project VALUES (@comcod, N'P003', N'Lakeside Residency');

-- Accounts (code book): insert only the ones that are missing
INSERT dbo.acc_code_book (comcod, acccode, accdesc)
SELECT @comcod, v.acccode, v.accdesc
FROM (VALUES
        (N'180010010002', N'AR - Green Valley Tower'),
        (N'180010010003', N'AR - Lakeside Residency'),
        (N'190010010001', N'Cash in Hand'),
        (N'190020010008', N'City Bank PLC CD A/C-7788'),
        (N'400010010001', N'Sales - Apartment')
     ) AS v(acccode, accdesc)
WHERE NOT EXISTS (SELECT 1 FROM dbo.acc_code_book c WHERE c.comcod = @comcod AND c.acccode = v.acccode);

-- Resources (customers / items)
INSERT dbo.res_code_inf (comcod, rescode, resdesc)
SELECT @comcod, v.rescode, v.resdesc
FROM (VALUES
        (N'500100110006', N'02A APRT. B-4 {Nasrin Akter}'),
        (N'500100110007', N'03C APRT. C-2 {Mahfuz Hasan}'),
        (N'500100110008', N'01B APRT. A-3 {Karim Uddin}')
     ) AS v(rescode, resdesc)
WHERE NOT EXISTS (SELECT 1 FROM dbo.res_code_inf r WHERE r.comcod = @comcod AND r.rescode = v.rescode);

-- ───────── 1) Normal bank deposit with a cheque ─────────
IF NOT EXISTS (SELECT 1 FROM dbo.acc_voucher_master WHERE comcod = @comcod AND voucher_number = N'BC202612000002')
BEGIN
    INSERT dbo.acc_voucher_master (comcod, voucher_number, voucher_date, voucher_type_code, received_from, chequeno, cheque_date,
                                   received_bank, deposit_bank_cash, project_code, ref_no, narration, createdby)
    VALUES (@comcod, N'BC202612000002', '2026-12-03', N'BC', N'Karim Uddin (A-3)', N'CHQ-004512', '2026-12-02',
            N'Dutch-Bangla Bank PLC', N'City Bank PLC CD A/C-7788', N'P002', N'REF-GV-0003',
            N'Booking money received for apartment A-3', N'iTech Velocity');
    SET @vouid = SCOPE_IDENTITY();
    INSERT dbo.acc_voucher_detail (comcod, vouid, line_no, acccode, rescode, unit, qty, rate, dramt, cramt) VALUES
        (@comcod, @vouid, 1, N'180010010002', N'500100110008', N'SFT', 0, 0, 0,      250000),
        (@comcod, @vouid, 2, N'190020010008', NULL,            NULL,  0, 0, 250000, 0);
END

-- ───────── 2) Cash receipt: NO cheque (cheque_date NULL) and paisa in the amount ─────────
IF NOT EXISTS (SELECT 1 FROM dbo.acc_voucher_master WHERE comcod = @comcod AND voucher_number = N'CR202612000001')
BEGIN
    INSERT dbo.acc_voucher_master (comcod, voucher_number, voucher_date, voucher_type_code, received_from, chequeno, cheque_date,
                                   received_bank, deposit_bank_cash, project_code, ref_no, narration, createdby)
    VALUES (@comcod, N'CR202612000001', '2026-12-05', N'CR', N'Mahfuz Hasan (C-2)', NULL, NULL,
            NULL, N'Cash in Hand', N'P003', NULL, N'Installment received in cash', N'iTech Velocity');
    SET @vouid = SCOPE_IDENTITY();
    INSERT dbo.acc_voucher_detail (comcod, vouid, line_no, acccode, rescode, unit, qty, rate, dramt, cramt) VALUES
        (@comcod, @vouid, 1, N'180010010003', N'500100110007', N'SFT', 0, 0, 0,        45500.50),
        (@comcod, @vouid, 2, N'190010010001', NULL,            NULL,  0, 0, 45500.50,  0);
END

-- ───────── 3) Several credit lines with qty / rate and a large total (Twelve Lakh) ─────────
IF NOT EXISTS (SELECT 1 FROM dbo.acc_voucher_master WHERE comcod = @comcod AND voucher_number = N'BC202612000003')
BEGIN
    INSERT dbo.acc_voucher_master (comcod, voucher_number, voucher_date, voucher_type_code, received_from, chequeno, cheque_date,
                                   received_bank, deposit_bank_cash, project_code, ref_no, narration, createdby)
    VALUES (@comcod, N'BC202612000003', '2026-12-07', N'BC', N'Multiple Clients', N'CHQ-998877', '2026-12-06',
            N'Agrani Bank, Islami Bank BD', N'Standard Bank Ltd CD A/C-4142', N'P001', N'REF-MULTI-01',
            N'Collection against three apartments', N'iTech Velocity');
    SET @vouid = SCOPE_IDENTITY();
    INSERT dbo.acc_voucher_detail (comcod, vouid, line_no, acccode, rescode, unit, qty, rate, dramt, cramt) VALUES
        (@comcod, @vouid, 1, N'180010010001', N'500100110005', N'SFT', 100, 5000, 0, 500000),
        (@comcod, @vouid, 2, N'180010010002', N'500100110006', N'SFT',  80, 6250, 0, 500000),
        (@comcod, @vouid, 3, N'180010010003', N'500100110007', N'SFT',  50, 4000, 0, 200000),
        (@comcod, @vouid, 4, N'190020010007', NULL,            NULL,     0,    0, 1200000, 0);
END

-- ───────── 4) Long narration (tests text wrapping) and paisa in words ─────────
IF NOT EXISTS (SELECT 1 FROM dbo.acc_voucher_master WHERE comcod = @comcod AND voucher_number = N'BC202612000004')
BEGIN
    INSERT dbo.acc_voucher_master (comcod, voucher_number, voucher_date, voucher_type_code, received_from, chequeno, cheque_date,
                                   received_bank, deposit_bank_cash, project_code, ref_no, narration, createdby)
    VALUES (@comcod, N'BC202612000004', '2026-12-09', N'BC', N'Nasrin Akter (B-4)', N'CHQ-110022', '2026-12-08',
            N'Brac Bank PLC', N'Standard Bank Ltd CD A/C-4142', N'P002', N'REF-GV-0011',
            N'Partial payment received against the second installment of apartment B-4 as per the sales agreement dated 15 September 2026. '
            + N'The remaining balance will be collected in two equal parts in January and February 2027 together with the service charge '
            + N'and the utility connection fee mentioned in the schedule of payment.', N'iTech Velocity');
    SET @vouid = SCOPE_IDENTITY();
    INSERT dbo.acc_voucher_detail (comcod, vouid, line_no, acccode, rescode, unit, qty, rate, dramt, cramt) VALUES
        (@comcod, @vouid, 1, N'180010010002', N'500100110006', N'SFT', 0, 0, 0,        15250.75),
        (@comcod, @vouid, 2, N'190020010007', NULL,            NULL,  0, 0, 15250.75,  0);
END

-- ───────── 5) 59 credit lines + 1 debit line (tests the page break and repeating table header) ─────────
IF NOT EXISTS (SELECT 1 FROM dbo.acc_voucher_master WHERE comcod = @comcod AND voucher_number = N'BC202612000005')
BEGIN
    INSERT dbo.acc_voucher_master (comcod, voucher_number, voucher_date, voucher_type_code, received_from, chequeno, cheque_date,
                                   received_bank, deposit_bank_cash, project_code, ref_no, narration, createdby)
    VALUES (@comcod, N'BC202612000005', '2026-12-10', N'BC', N'Bulk Collection', N'CHQ-555001', '2026-12-10',
            N'Mixed Banks', N'City Bank PLC CD A/C-7788', N'P003', N'REF-BULK-59', N'Bulk collection for page-break testing', N'iTech Velocity');
    SET @vouid = SCOPE_IDENTITY();

    -- Generate numbers 1..59 without a loop: cross join two system views and number the rows
    ;WITH n AS (SELECT TOP (59) ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS i FROM sys.all_objects a CROSS JOIN sys.all_objects b)
    INSERT dbo.acc_voucher_detail (comcod, vouid, line_no, acccode, rescode, unit, qty, rate, dramt, cramt)
    SELECT @comcod, @vouid, i, N'400010010001',
           CASE i % 3 WHEN 0 THEN N'500100110006' WHEN 1 THEN N'500100110007' ELSE N'500100110008' END,   -- Cycle through 3 resources
           N'SFT', 10, 100, 0, 1000
    FROM n;

    INSERT dbo.acc_voucher_detail (comcod, vouid, line_no, acccode, rescode, unit, qty, rate, dramt, cramt)
    VALUES (@comcod, @vouid, 60, N'190020010008', NULL, NULL, 0, 0, 59000, 0);   -- Matching debit line
END

-- ───────── 6) ERROR TEST: header only, no detail lines -> API must answer "This voucher has no detail lines." ─────────
IF NOT EXISTS (SELECT 1 FROM dbo.acc_voucher_master WHERE comcod = @comcod AND voucher_number = N'BC202612000099')
    INSERT dbo.acc_voucher_master (comcod, voucher_number, voucher_date, voucher_type_code, received_from, chequeno, cheque_date,
                                   received_bank, deposit_bank_cash, project_code, ref_no, narration, createdby)
    VALUES (@comcod, N'BC202612000099', '2026-12-11', N'BC', N'Test Empty Voucher', NULL, NULL,
            NULL, N'Cash in Hand', N'P001', NULL, N'Header without lines (error test)', N'iTech Velocity');
GO