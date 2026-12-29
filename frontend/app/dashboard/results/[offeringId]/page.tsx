"use client";

import { useParams } from "next/navigation";
import { useCallback, useState } from "react";
import { Exams } from "@/components/results/Exams";
import { FinalResults } from "@/components/results/FinalResults";
import { ButtonLink } from "@/components/ui/Button";
import { DetailPage } from "@/components/ui/DetailPage";
import { PageHeader } from "@/components/ui/PageHeader";
import { Tabs } from "@/components/ui/Tabs";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { subjectPhoto } from "@/lib/photos";
import type { Assessment, OfferingResults } from "@/lib/types";

export default function OfferingResultsPage() {
  const { offeringId } = useParams<{ offeringId: string }>();
  const [tab, setTab] = useState<"exams" | "results">("exams");
  const state = useLoad(
    useCallback(async () => {
      const [exams, results] = await Promise.all([
        read<Assessment[]>(`/api/assessments?offeringId=${offeringId}`),
        read<OfferingResults>(`/api/results/offerings/${offeringId}`),
      ]);
      return { exams, results };
    }, [offeringId])
  );

  return (
    <DetailPage what="subject" state={state} name={(d) => d.results.courseCode}>
      {({ exams, results }) => (
        <>
          <PageHeader
            photo={subjectPhoto(results.courseName)}
            title={`${results.courseCode} ${results.courseName}`}
            description={`Exams and results, ${results.termName}${results.batchName ? `, batch ${results.batchName}` : ""}`}
            actions={<ButtonLink href={`/dashboard/offerings/${results.offeringId}`}>Open the subject</ButtonLink>}
          />
          <Tabs
            label="Exams and results"
            value={tab}
            onChange={setTab}
            tabs={[
              { key: "exams", label: "Exams and quizzes", count: exams.length },
              { key: "results", label: "Final results" },
            ]}
          >
            {tab === "exams" ? (
              <Exams results={results} exams={exams} onChanged={state.reload} />
            ) : (
              <FinalResults results={results} onChanged={state.reload} />
            )}
          </Tabs>
        </>
      )}
    </DetailPage>
  );
}
