import { skillsConfig, skillsSectionConfig } from "@/config/skills";
import type { SkillCategory, SkillIcon, SkillItem } from "@/config/types";
import { cn } from "@/lib/utils";
import AiSdk from "@/public/stacks/ai-sdk";
import CursorIcon from "@/public/stacks/cursor";
import NextjsIcon from "@/public/stacks/nextjs";
import ReactIcon from "@/public/stacks/react";
import TailwindIcon from "@/public/stacks/tailwind";
import TSIcon from "@/public/stacks/ts";
import JSIcon from "@/public/stacks/js";
import type { ComponentType } from "react";
import { BsClaude, BsRobot } from "react-icons/bs";
import { DiJava } from "react-icons/di";
import { FaSearch } from "react-icons/fa";
import {
  SiBun,
  SiCmake,
  SiCplusplus,
  SiCss,
  SiDocker,
  SiExpress,
  SiFastapi,
  SiGit,
  SiGithubactions,
  SiHtml5,
  SiLangchain,
  SiMongodb,
  SiMysql,
  SiNetlify,
  SiNodedotjs,
  SiPostgresql,
  SiPostman,
  SiPython,
  SiSwagger,
  SiVercel,
  SiZedindustries,
} from "react-icons/si";
import { TbBrain, TbDatabase, TbPrompt, TbSparkles, TbTopologyStar3 } from "react-icons/tb";

type IconProps = { size: string };

function adapt(
  Icon: ComponentType<{
    size?: string | number;
    className?: string;
    "aria-hidden"?: boolean | "true" | "false";
    focusable?: boolean | "true" | "false" | "auto";
  }>,
): ComponentType<IconProps> {
  return function AdaptedIcon({ size }: IconProps) {
    return <Icon size={size} aria-hidden="true" focusable="false" />;
  };
}

const skillIconMap: Record<SkillIcon, ComponentType<IconProps>> = {
  javascript: JSIcon,
  typescript: TSIcon,
  python: adapt(SiPython),
  cpp: adapt(SiCplusplus),
  java: adapt(DiJava),
  sql: adapt(TbDatabase),
  react: ReactIcon,
  nextjs: NextjsIcon,
  html5: adapt(SiHtml5),
  css3: adapt(SiCss),
  tailwind: TailwindIcon,
  nodejs: adapt(SiNodedotjs),
  express: adapt(SiExpress),
  fastapi: adapt(SiFastapi),
  "rest-apis": adapt(SiSwagger),
  postgresql: adapt(SiPostgresql),
  mysql: adapt(SiMysql),
  mongodb: adapt(SiMongodb),
  llms: adapt(BsRobot),
  "gen-ai": adapt(TbSparkles),
  "agentic-ai": adapt(TbTopologyStar3),
  "prompt-engineering": adapt(TbPrompt),
  rag: adapt(TbBrain),
  "semantic-search": adapt(FaSearch),
  embeddings: adapt(TbBrain),
  langchain: adapt(SiLangchain),
  langgraph: adapt(SiLangchain),
  "agent-orchestration": adapt(TbTopologyStar3),
  git: adapt(SiGit),
  "github-actions": adapt(SiGithubactions),
  cmake: adapt(SiCmake),
  docker: adapt(SiDocker),
  postman: adapt(SiPostman),
  vercel: adapt(SiVercel),
  netlify: adapt(SiNetlify),
  bun: adapt(SiBun),
  cursor: CursorIcon,
  "ai-sdk": AiSdk,
  claude: adapt(BsClaude),
  zed: adapt(SiZedindustries),
};

const enabledSkills = skillsConfig
  .filter((skill) => skill.enabled !== false)
  .sort((a, b) => a.order - b.order);

function skillsForCategory(categoryId: SkillCategory): SkillItem[] {
  return enabledSkills.filter((skill) => skill.category === categoryId);
}

function SkillChip({ skill }: { skill: SkillItem }) {
  const Icon = skillIconMap[skill.icon];

  // Deliberately no hover:/focus-visible: styles here. These chips are labels,
  // not controls: there is nothing to click and nothing to focus (a div with
  // no tabIndex can never receive focus, so a focus ring is unreachable CSS).
  // Styling them like interactive filter chips made users click them without
  // any action. If these ever become filters or links, restore the affordances
  // along with the handler.
  const chipClasses =
    "no-js-visible inline-flex items-center gap-1.5 rounded-lg border border-dashed px-3 py-1 text-sm text-muted-foreground";

  return (
    <div className={chipClasses}>
      {Icon ? (
        <span aria-hidden="true" className="inline-flex shrink-0">
          <Icon size="18" />
        </span>
      ) : null}
      <span className="font-medium">{skill.name}</span>
    </div>
  );
}

export function Skills() {
  const categories = skillsSectionConfig.categories;

  return (
    <section className="cv-auto border-t border-dashed pt-6">
      <h2 className="no-js-visible section-heading">
        {skillsSectionConfig.title}
      </h2>
      {categories.map((category, groupIndex) => {
        const categorySkills = skillsForCategory(category.id);

        if (categorySkills.length === 0) return null;

        return (
          <div
            key={category.id}
            className={cn(
              "flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-6 px-6 py-3.5 border-b",
              groupIndex === categories.length - 1 ? "border-none" : "",
            )}
          >
            <span className="shrink-0 w-36 font-mono text-xs tracking-wider text-muted-foreground">
              {`0${groupIndex + 1}`.padStart(2, "0") + " " + category.label}
            </span>

            <div className="flex flex-wrap gap-2 flex-1">
              {categorySkills.map((skill) => (
                <SkillChip key={skill.id} skill={skill} />
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}
