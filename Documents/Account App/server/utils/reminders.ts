type CompanyLike = {
  id: string;
  incorporation_date: string | null;
  year_end_month: number;
  year_end_day: number;
  br_expiry_date: string | null;
  has_employees: boolean;
  has_tax_representative: boolean;
  e_filing: boolean;
};

function accountingCode(month: number) {
  if (month === 12) return "D";
  if (month >= 1 && month <= 3) return "M";
  return "N";
}

function profitsTaxDue(company: CompanyLike, issueYear: number) {
  const issue = firstWorkingDayOfApril(issueYear);
  const code = accountingCode(company.year_end_month);
  if (!company.has_tax_representative) {
    return addMonths(issue, 1);
  }
  if (code === "N") {
    return company.e_filing ? addMonths(issue, 2) : addMonths(issue, 1);
  }
  if (code === "D") {
    return company.e_filing ? `${issueYear}-10-02` : `${issueYear}-08-31`;
  }
  return company.e_filing ? `${issueYear}-12-30` : `${issueYear}-11-30`;
}

function nextAnniversary(incorporationDate: string, fromYear: number) {
  const [, month, day] = incorporationDate.split("-");
  return `${fromYear}-${month}-${day}`;
}

export function buildReminderDrafts(company: CompanyLike, today = isoDate(new Date())) {
  const drafts: Array<{ kind: string; title: string; due_date: string; notes: string }> = [];
  const year = Number(today.slice(0, 4));

  if (company.has_employees) {
    for (let offset = -1; offset <= 12; offset += 1) {
      const cursor = parseIsoDate(`${today.slice(0, 8)}01`);
      cursor.setUTCMonth(cursor.getUTCMonth() + offset);
      const payYear = cursor.getUTCFullYear();
      const payMonth = cursor.getUTCMonth() + 1;
      const dueMonth = payMonth === 12 ? 1 : payMonth + 1;
      const dueYear = payMonth === 12 ? payYear + 1 : payYear;
      const rawDue = `${dueYear}-${String(dueMonth).padStart(2, "0")}-10`;
      drafts.push({
        kind: "mpf",
        title: `${payYear}年${payMonth}月強積金供款`,
        due_date: nextWorkingDay(rawDue),
        notes: "月薪僱員一般要喺下個月 10 號或之前供款。如當日係星期六、公眾假期或惡劣天氣，會順延。",
      });
    }

    for (const issueYear of [year, year + 1]) {
      const bir56Issue = firstWorkingDayOfApril(issueYear);
      drafts.push({
        kind: "bir56a",
        title: `${issueYear} 僱主報稅表 BIR56A`,
        due_date: addMonths(bir56Issue, 1),
        notes: "有僱員先需要交僱主報稅表。實際限期以稅務局發出嘅表格為準。",
      });
    }
  }

  if (company.br_expiry_date) {
    drafts.push({
      kind: "br",
      title: "商業登記證續期",
      due_date: company.br_expiry_date,
      notes: "稅務局通常會喺到期前一個月發出續期通知。請喺商業登記證到期日前完成續期。",
    });
  }

  if (company.incorporation_date) {
    for (const y of [year, year + 1]) {
      const anniversary = nextAnniversary(company.incorporation_date, y);
      if (anniversary >= company.incorporation_date) {
        const day42 = addDays(anniversary, 42);
        drafts.push({
          kind: "nar1",
          title: `${y} 公司周年申報 NAR1`,
          due_date: nextWorkingDay(day42, { saturdayCounts: true }),
          notes: "本地私人公司要喺註冊周年日起 42 日內交付周年申報。逾期費用會大幅增加。",
        });
      }
    }
  }

  for (const issueYear of [year, year + 1]) {
    drafts.push({
      kind: "bir51",
      title: `${issueYear}/${String(issueYear + 1).slice(2)} 利得稅報稅表 BIR51`,
      due_date: profitsTaxDue(company, issueYear),
      notes:
        "稅務局一般喺 4 月第一個工作天整批發出報稅表。有稅務代表時，限期會按年結日代碼 N／D／M 同會唔會電子報稅而不同。請以稅局通知書為準，並可喺呢頁改實際限期。期內如有總收入，要連同財務報表同稅務計算表一齊交。",
    });
  }

  const yearEnd = `${year}-${String(company.year_end_month).padStart(2, "0")}-${String(company.year_end_day).padStart(2, "0")}`;
  const nextYearEnd = yearEnd >= today ? yearEnd : `${year + 1}-${String(company.year_end_month).padStart(2, "0")}-${String(company.year_end_day).padStart(2, "0")}`;
  drafts.push({
    kind: "audit",
    title: "準備年結財務報表同核數",
    due_date: addMonths(nextYearEnd, 3),
    notes: "香港有限公司報稅通常要準備財務報表；需要法定審計時，要交執業會計師審核。呢個只係內部準備提醒。",
  });

  return drafts.filter((item) => item.due_date >= addMonths(today, -2));
}

export async function regenerateReminders(company: CompanyLike) {
  const admin = createAdminSupabaseClient();
  const drafts = buildReminderDrafts(company);
  for (const draft of drafts) {
    await admin.from("reminders").upsert(
      {
        company_id: company.id,
        kind: draft.kind,
        title: draft.title,
        due_date: draft.due_date,
        notes: draft.notes,
      },
      { onConflict: "company_id,kind,due_date" },
    );
  }
}
