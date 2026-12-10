import { GithubActivity } from "@/components/landing/github-activity";
import { LeetcodeActivity } from "@/components/landing/leetcode-activity";

export function Activity() {
  return (
    <section
      aria-labelledby="activity-heading"
      className="border-t border-dashed pt-6 max-xl:[content-visibility:auto] max-md:[contain-intrinsic-size:auto_1800px] md:max-xl:[contain-intrinsic-size:auto_1000px]"
    >
      <h2 id="activity-heading" className="section-heading">
        Activity
      </h2>
      <GithubActivity />
      <LeetcodeActivity />
    </section>
  );
}
