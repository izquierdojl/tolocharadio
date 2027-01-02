---
description: Implementar un cambio aprobado
argument-hint: "[nombre-del-cambio]"
model: sonnet
context: fork
background: false
allowed-tools:
  - Skill(openspec-apply-change)
  - Skill(openspec-archive-change)
  - Skill(openspec-explore)
  - Skill(openspec-propose)
  - Skill(openspec-sync-specs)
  - Skill(openspec-verify-change)
  - Bash(openspec *)
disable-model-invocation: true
---
<!-- generado por sdd-template: no editar, usar "sdd sync" -->
Usa la skill `openspec-apply-change`: $ARGUMENTS
