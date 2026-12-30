import { CONFIG_TOML, deindent, STATE_FILE, TestBed } from "@/lib/index.ts";

Deno.test("glob ending in ** matches all files below a folder that exists only in the target", async (t) => {
  const { testbed, testDir } = await TestBed.create(t, {
    configToml: deindent`
      [[sync]]
      source = "./source"
      target = "./target"
      globs = ["matched-folder/**"]
    `,
    faketime: "2020-01-01T00:00:00Z",
    files: [
      `user:user | 644 | 0 | config.toml | ${CONFIG_TOML}`,
      "user:user | 755 | 0 | source/",
      "user:user | 755 | 0 | target/",
      "user:user | 644 | 0 | target/file-outside-glob.txt | outside",
      "user:user | 755 | 0 | target/matched-folder/",
      "user:user | 644 | 0 | target/matched-folder/file-directly-in-folder.txt | direct",
      "user:user | 755 | 0 | target/matched-folder/subfolder/",
      "user:user | 644 | 0 | target/matched-folder/subfolder/file-in-subfolder.txt | nested",
    ],
  });

  await testbed.run({ args: ["--config", "config.toml", "status"] });
  testbed.assertOutput({
    code: 0,
    stdout: deindent`
      source -> target: 0
      target -> source: 2
    `,
    stderr: "",
  });

  await testbed.run({ args: ["--config", "config.toml", "status", "--short"] });
  testbed.assertOutput({
    code: 0,
    stdout: deindent`
      2←
    `,
    stderr: "",
  });

  await testbed.run({ args: ["--config", "config.toml", "diff"], env: { TZ: "UTC" } });
  testbed.assertOutput({
    code: 0,
    stdout: deindent`
      === matched-folder/file-directly-in-folder.txt (target -> source) ===
      --- ${testDir}/target/matched-folder/file-directly-in-folder.txt${"\t"}2020-01-01 00:00:00.000000000 +0000
      +++ ${testDir}/source/matched-folder/file-directly-in-folder.txt
      @@ -1 +1 @@
      -direct
      \ No newline at end of file
      +(file missing)
      \ No newline at end of file
      === matched-folder/subfolder/file-in-subfolder.txt (target -> source) ===
      --- ${testDir}/target/matched-folder/subfolder/file-in-subfolder.txt${"\t"}2020-01-01 00:00:00.000000000 +0000
      +++ ${testDir}/source/matched-folder/subfolder/file-in-subfolder.txt
      @@ -1 +1 @@
      -nested
      \ No newline at end of file
      +(file missing)
      \ No newline at end of file
    `,
    stderr: "",
  });

  await testbed.run({ args: ["--config", "config.toml", "sync"] });
  testbed.assertOutput({
    code: 0,
    stdout: deindent`
      copied target -> matched-folder/file-directly-in-folder.txt
      copied target -> matched-folder/subfolder/file-in-subfolder.txt

      source -> target: 0
      target -> source: 2
      deleted target:   0
      deleted source:   0
    `,
    stderr: "",
  });

  await testbed.assertTestDir([
    `user:user | 644 | 0 | config.cfgsync.state | ${STATE_FILE}`,
    `user:user | 644 | 0 | config.toml | ${CONFIG_TOML}`,
    "user:user | 755 | 0 | source/",
    "user:user | 755 | 0 | source/matched-folder/",
    "user:user | 644 | 0 | source/matched-folder/file-directly-in-folder.txt | direct",
    "user:user | 755 | 0 | source/matched-folder/subfolder/",
    "user:user | 644 | 0 | source/matched-folder/subfolder/file-in-subfolder.txt | nested",
    "user:user | 755 | 0 | target/",
    "user:user | 644 | 0 | target/file-outside-glob.txt | outside",
    "user:user | 755 | 0 | target/matched-folder/",
    "user:user | 644 | 0 | target/matched-folder/file-directly-in-folder.txt | direct",
    "user:user | 755 | 0 | target/matched-folder/subfolder/",
    "user:user | 644 | 0 | target/matched-folder/subfolder/file-in-subfolder.txt | nested",
  ]);
});
