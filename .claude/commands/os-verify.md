---
description: Verificar la implementación contra la spec
argument-hint: "[nombre-del-cambio]"
model: opus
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
Usa la skill `openspec-verify-change`: $ARGUMENTS
