// Layered data analytics pipeline — type "pipeline". GENERIC template.
// Uses the THEME via themed creators (stage / band / endpoint): pale per-stage tints,
// neutral band, theme-aware (light-dark) colors — no hand-picked hex. Engine does the layout.
import { writeFileSync } from "node:fs";
import { Diagram, group, frame, icon, stage, band, endpoint, phantom, renderTree } from "drawio-ai-kit";

const d = new Diagram("pipeline");

const edgeStage = stage("edge", 0, "1. Edge & Auth", [
  icon("cf", "cloudfront", "CloudFront (OAC)"),
  icon("s3_web", "s3", "S3 Frontend (Private)"),
  icon("cognito", "cognito", "Cognito User Pool"),
], { gap: 50 });

const apiStage = stage("api", 1, "2. API & Upload", [
  icon("apigw", "api_gateway", "API Gateway HTTP API"),
  icon("fn_api", "lambda", "Lambda: presign & jobs"),
  icon("s3_raw", "s3", "S3 Raw Bucket (uploads/)"),
], { gap: 50 });

const queueStage = stage("queue", 2, "3. Async Buffer", [
  icon("sqs_main", "sqs", "SQS Jobs Queue"),
  icon("sqs_dlq", "sqs", "SQS DLQ (max 3x)"),
], { gap: 56 });

const workerStage = stage("worker", 3, "4. Process & Store", [
  phantom("worker_row", "", { dir: "row", gap: 56, align: "top", header: 0 }, [
    phantom("worker_l", "", { dir: "col", gap: 56, header: 0 }, [
      icon("fn_proc", "lambda", "Lambda: processor\n(Pillow)"),
      icon("s3_out", "s3", "S3 Processed Bucket"),
    ]),
    phantom("worker_r", "", { dir: "col", gap: 56, header: 0 }, [
      icon("sns", "sns", "SNS Notifications"),
      icon("ddb", "dynamodb", "DynamoDB Jobs (PITR)"),
    ]),
  ]),
]);

const ops = band("ops", "Security · Config · Observability (Cross-Cutting)", [
  icon("iam", "identity_and_access_management", "IAM Least Privilege"),
  icon("kms", "key_management_service", "KMS / SSE-S3"),
  icon("ssm", "systems_manager", "SSM Parameter Store"),
  icon("cw", "cloudwatch_2", "CloudWatch Dashboard & Alarms"),
]);

const region = group("region", "group_region", "Region: ap-southeast-1", { dir: "col", gap: 36 }, [
  phantom("pipe", "", { dir: "row", gap: 52, align: "top", header: 0 }, [edgeStage, apiStage, queueStage, workerStage]),
  ops,
]);

const cloud = group("aws", "group_aws_cloud_alt", "AWS Cloud", { dir: "col", gap: 24 }, [region]);

const tree = phantom("root", "", { dir: "row", gap: 52, align: "center", header: 0, pad: 10 }, [
  endpoint("user", "User Browser\n\nHTML/JS App\nUpload & View"),
  cloud,
  endpoint("notify", "Email & Alerts\n\nJob Complete &\nDLQ Alarms"),
]);

renderTree(d, tree, [40, 80]);
d.title("AWS SAA Capstone — Serverless Image Processing Platform");

d.link("user", "cf", "Load Web", { step: 1 });
d.link("cf", "s3_web", "OAC", { badgePos: 0.2 });
d.link("user", "cognito", "Login (JWT)", { step: 2 });
d.link("user", "apigw", "POST/GET /jobs", { step: 3 });
d.link("apigw", "fn_api", "JWT Auth", { step: 4, badgePos: 0.2 });
d.link("fn_api", "s3_raw", "Presigned PUT", { dash: true, badgePos: 0.2 });
d.link("s3_raw", "sqs_main", "ObjectCreated", { step: 5 });
d.link("sqs_main", "sqs_dlq", "fail 3x", { dash: true, badgePos: 0.2 });
d.link("sqs_main", "fn_proc", "Batch + Idempotent", { step: 6 });
d.link("fn_proc", "s3_out", "Thumbnail", { step: 7, badgePos: 0.25 });
d.link("fn_proc", "ddb", "Status DONE");
d.link("fn_proc", "sns", "Notify", { step: 8 });
d.link("sns", "notify", "Email");
d.link("sqs_dlq", "ops", "DLQ Alarm", { dash: true, dir: "TB" });

const res = d.validate();
console.log("VALIDATE:", JSON.stringify({ ok: res.ok, errors: res.errors, warnings: res.warnings, advice: res.audit.advice }));
writeFileSync(new URL("./architecture.drawio", import.meta.url), d.mxfile("AWS SAA Capstone — Serverless Image Processing Platform"));

// Self-check tail (added by `drawio-ai scaffold`): one run = build + validate + render + issues.
import { execFileSync as __exec } from "node:child_process";
// `drawio-ai run` sets DRAWIO_AI_CLI, so this works even when drawio-ai is not on PATH
const __cli = (a) => process.env.DRAWIO_AI_CLI
  ? __exec(process.execPath, [process.env.DRAWIO_AI_CLI, ...a], { encoding: "utf8" })
  : __exec("drawio-ai", a, { encoding: "utf8" });
const __f = new URL("./architecture.drawio", import.meta.url).pathname;
try {
  console.log(__cli(["render", __f, "--check", "-o", __f + ".png"]).trim());
} catch (e) { console.error("RENDER-SKIPPED:", String(e.message).split("\n")[0]); }
