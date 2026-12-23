#!/usr/bin/env bash
# Runs the database security tests on a throwaway PostgreSQL database.
# Needs PostgreSQL installed. GitHub Actions does this automatically (see .github/workflows/ci.yml).
set -euo pipefail
DB=${TEST_DATABASE_URL:?Set TEST_DATABASE_URL to an EMPTY test database, e.g. postgres://postgres:postgres@localhost:5432/gemvault_test}
cd "$(dirname "$0")/.."
psql "$DB" -v ON_ERROR_STOP=1 -q -c "drop schema if exists public cascade; drop schema if exists auth cascade; drop schema if exists t cascade; drop schema if exists storage cascade; create schema public;"
psql "$DB" -v ON_ERROR_STOP=1 -q -f supabase/tests/00_supabase_stub.sql
for f in supabase/migrations/*.sql; do psql "$DB" -v ON_ERROR_STOP=1 -q -f "$f"; done
run_sql_test () {
  if out=$(psql "$DB" -v ON_ERROR_STOP=1 -f "$1" 2>&1); then
    echo "$out" | grep -E "PASS|ALL " | sed 's/^.*NOTICE:  //'
  else
    echo "$out" | grep -E "PASS|FAIL|ERROR" | sed 's/^.*\(NOTICE\|ERROR\):  //'
    echo "Security tests FAILED in $1." >&2
    exit 1
  fi
}
run_sql_test supabase/tests/rls.test.sql
run_sql_test supabase/tests/ledger.test.sql
run_sql_test supabase/tests/reports.test.sql
run_sql_test supabase/tests/returns.test.sql
run_sql_test supabase/tests/trading_deletes.test.sql
run_sql_test supabase/tests/sr_no.test.sql
run_sql_test supabase/tests/money.test.sql
run_sql_test supabase/tests/rename_delete_money.test.sql
run_sql_test supabase/tests/refresh_costs.test.sql
run_sql_test supabase/tests/invoice_settings.test.sql
run_sql_test supabase/tests/holds_memo.test.sql
run_sql_test supabase/tests/buyer_payments.test.sql
run_sql_test supabase/tests/pvinere.test.sql
run_sql_test supabase/tests/pv_staff.test.sql
run_sql_test supabase/tests/pv_expenses.test.sql
run_sql_test supabase/tests/memo_list.test.sql
run_sql_test supabase/tests/adornet.test.sql
run_sql_test supabase/tests/share.test.sql
run_sql_test supabase/tests/share_more.test.sql
run_sql_test supabase/tests/buyer_accounts.test.sql
run_sql_test supabase/tests/buyer_portal.test.sql
run_sql_test supabase/tests/delete_buyer_request.test.sql
run_sql_test supabase/tests/catalogue_out_of_stock.test.sql
run_sql_test supabase/tests/private_pieces.test.sql
run_sql_test supabase/tests/company_profit.test.sql
run_sql_test supabase/tests/access_request_interest.test.sql
run_sql_test supabase/tests/made_to_order.test.sql
run_sql_test supabase/tests/buyer_numbers.test.sql
bash scripts/concurrency-test.sh "$DB"
echo "Security tests finished: all passed."
