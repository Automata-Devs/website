"use client";

import Link from "next/link";
import { ViewTransition } from "react";
import { BigList } from "@/components/big-list";
import { Demo } from "@/components/demos";
import { Icon } from "@/components/icon";
import { ProjectIcon } from "@/components/project-icon";
import { buttonVariants } from "@/components/ui/button";
import { projects } from "@/lib/site";

export const ProjectList = () => (
  <BigList
    items={projects.map((p) => ({
      id: p.slug,
      title: (
        <ViewTransition name={`project-${p.slug}`} share="name" default="none">
          <span className="inline-block">{p.name}</span>
        </ViewTransition>
      ),
      icon: <ProjectIcon slug={p.slug} className="size-8 md:size-11" />,
      label: p.kind,
      text: p.summary,
      action: (
        <Link href={`/projects/${p.slug}`} className={buttonVariants({ size: "lg" })}>
          See {p.name}
          <Icon name="arrow" />
        </Link>
      ),
      sample: <Demo slug={p.slug} />,
    }))}
  />
);
