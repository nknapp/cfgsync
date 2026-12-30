import { CONFIG_TOML, deindent, TestBed } from "@/lib/index.ts";

Deno.test("glob ending in ** finds all files below the folder, even if the folder exists only in the target", async (t) => {
  const { testbed } = await TestBed.create(t, ({ testDir }) => ({
    configToml: deindent`
      [[sync]]
      source = "./source/"
      target = "${testDir}/target"
      globs = ["etc/lightdm/**"]
    `,
    faketime: "2020-01-01T00:00:00Z",
    files: [
      `user:user | 644 | 0 | config.toml | ${CONFIG_TOML}`,
      "user:user | 755 | 0 | source/",
      "user:user | 755 | 0 | target/",
      "user:user | 755 | 0 | target/etc/",
      "user:user | 755 | 0 | target/etc/lightdm/",
      "user:user | 644 | 0 | target/etc/lightdm/lightdm.conf | main",
      "user:user | 755 | 0 | target/etc/lightdm/sub/",
      "user:user | 644 | 0 | target/etc/lightdm/sub/users.conf | users",
    ],
  }));

  await testbed.testStatus("config.toml", {
    short: deindent`
      2←
    `,
    normal: deindent`
      source -> target: 0
      target -> source: 2
    `,
  });
});
