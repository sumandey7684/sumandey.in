import { GithubActivity } from "@/components/landing/github-activity";
import { LeetcodeActivity } from "@/components/landing/leetcode-activity";

export function Activity() {
  return (
    <section
      aria-labelledby="activity-heading"
      className="cv-auto border-t border-dashed pt-6"
    >
      <h2 id="activity-heading" className="section-heading">
        Activity
      </h2>
      <GithubActivity />
      <LeetcodeActivity />
    </section>
  );
}
