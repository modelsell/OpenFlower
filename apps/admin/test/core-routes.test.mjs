import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const source = (path) =>
  readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
const workspaceFile = (path) => new URL(`../../${path}`, import.meta.url);

test("core admin menus keep growth, commerce, creation, and canvas operations", () => {
  const routes = source("router/routes.ts");

  for (const menu of [
    "CanvasMenu",
    "OrderMenu",
    "PackageMenu",
    "SalesMenu",
    "PayMenu",
    "AudioMenu",
  ]) {
    assert.match(routes, new RegExp(`\\b${menu}\\b`));
  }
});

test("admin sidebar follows the core operations workflow", () => {
  const sections = JSON.parse(source("router/navigation.config.json"));
  assert.deepEqual(sections.map(section => section.title), [
    "运营概览", "模型与创作", "用户与增长", "交易结算", "站点与系统",
  ]);
  const groups = sections.flatMap(section => section.groups);
  assert.ok(groups.find(group => group.key === 'models').items.some(item => item.path === '/function/aiVideo'));
  assert.ok(groups.find(group => group.key === 'records').items.some(item => item.path === '/function/video-list'));
  assert.ok(groups.find(group => group.key === 'brand').items.some(item => item.path === '/client/menu'));
  assert.ok(groups.find(group => group.key === 'access').items.some(item => item.path === '/openflower/proxy-sites'));
});

test("admin sidebar renders route metadata as visible menu sections", () => {
  const sidebar = source("layouts/components/SubSidebar/index.vue");
  const sidebarItem = source("layouts/components/SidebarItem/index.vue");

  assert.match(sidebar, /route\.meta\?\.menuSection/);
  assert.match(sidebar, /class="menu-section__label"/);
  assert.match(sidebar, /v-for="\(section, sectionIndex\) in menuSections"/);
  assert.match(
    sidebarItem,
    /\.el-menu--inline \{[\s\S]*background-color: transparent !important/,
  );
  assert.doesNotMatch(sidebarItem, /background-color: #000 !important/);
});

test("admin parent menus redirect to existing core children", () => {
  assert.match(source("router/modules/ai.menu.ts"), /redirect: "\/ai\/list"/);
  assert.match(
    source("router/modules/client.menu.ts"),
    /redirect: "\/client\/base"/,
  );
  assert.match(source("router/modules/mj.menu.ts"), /redirect: '\/mj\/draw'/);
  assert.match(
    source("router/modules/storage.menu.ts"),
    /redirect: '\/storage\/storage'/,
  );
});

test("admin keeps explicitly retained growth and commerce capabilities", () => {
  assert.match(source("router/modules/user.menu.ts"), /path: 'signIn'/);
  assert.match(source("router/modules/sales.menu.ts"), /title: '提现工单管理'/);
  assert.match(source("router/modules/order.menu.ts"), /path: 'list'/);
  assert.match(source("router/modules/package.menu.ts"), /path: 'crami'/);
  assert.match(source("router/modules/pay.menu.ts"), /path: 'wechat'/);
});

test("campaign task management, desktop, and mini-program runtime are removed", () => {
  const routes = source("router/routes.ts");
  const apiAppModule = readFileSync(
    workspaceFile("api/src/app.module.ts"),
    "utf8",
  );
  const authController = readFileSync(
    workspaceFile("api/src/modules/auth/auth.controller.ts"),
    "utf8",
  );
  const authService = readFileSync(
    workspaceFile("api/src/modules/auth/auth.service.ts"),
    "utf8",
  );

  assert.doesNotMatch(routes, /\bTaskMenu\b|\/tasks\/list/);
  assert.doesNotMatch(apiAppModule, /\bMissionModule\b/);
  assert.doesNotMatch(
    `${authController}\n${authService}`,
    /wechatMiniRegisterOrLogin|wechatMiniAppId|wechatMiniAppSecret/,
  );

  for (const file of [
    "admin/src/router/modules/task.menu.ts",
    "admin/src/views/tasks/index.vue",
    "admin/src/api/modules/task.ts",
    "api/src/modules/mission/mission.module.ts",
    "api/database/migrations/create-mission-resources.sql",
    "desktop/package.json",
    "web/src/components/base/macTablebar.vue",
  ]) {
    assert.equal(existsSync(workspaceFile(file)), false);
  }
});

test("agent management is removed from admin routes and source", () => {
  const routes = source("router/routes.ts");
  assert.doesNotMatch(routes, /\bAgentMenu\b/);
  for (const file of [
    "router/modules/agent.menu.ts",
    "menu/modules/agent.menu.ts",
    "api/modules/agent.ts",
    "views/agent/list.vue",
    "views/agent/create.vue",
    "views/agent/runs.vue",
  ]) {
    assert.equal(existsSync(new URL(`../src/${file}`, import.meta.url)), false);
  }
});

test("retired global agent routes stay removed and canvas assistance requires a session", () => {
  const apiAppModule = readFileSync(
    workspaceFile("api/src/app.module.ts"),
    "utf8",
  );
  const canvas = readFileSync(
    workspaceFile("web/src/views/canvas/index.vue"),
    "utf8",
  );
  const canvasNodeTypes = readFileSync(
    workspaceFile("web/src/views/canvas/components/nodes/nodeTypes.ts"),
    "utf8",
  );
  const canvasSanitizer = readFileSync(
    workspaceFile("web/src/views/canvas/composables/utils/sanitize.ts"),
    "utf8",
  );

  assert.doesNotMatch(apiAppModule, /AgentModule|AgentCategoryModule/);
  assert.doesNotMatch(canvas, /from ['"][^'"]*composables\/useCanvasAgent['"]/);
  assert.match(canvas, /from ['"]\.\/agent\/useCanvasAgent['"]/);
  const canvasAgent = readFileSync(workspaceFile("api/src/modules/canvas/agent/canvasAgent.controller.ts"), "utf8");
  assert.match(canvasAgent, /@Controller\('canvas\/agent'\)/);
  assert.match(canvasAgent, /@UseGuards\(JwtAuthGuard\)/);
  assert.doesNotMatch(canvasNodeTypes, /AgentNode|agent:/);
  assert.doesNotMatch(canvasSanitizer, /['"]agent['"]/);

  for (const file of [
    "api/src/modules/agent/agent.module.ts",
    "api/src/modules/agent/agent.service.ts",
    "api/src/modules/agentCategory/agentCategory.module.ts",
    "web/src/api/agent.ts",
    "web/src/views/canvas/composables/useCanvasAgent.ts",
    "web/src/views/canvas/components/nodes/AgentNode.vue",
  ]) {
    assert.equal(existsSync(workspaceFile(file)), false);
  }
});
