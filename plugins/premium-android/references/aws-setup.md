# AWS Setup for Premium iOS

Configure AWS profiles for Bedrock asset generation (Bedrock Image) and IAM management.

## Prerequisites

- AWS CLI installed (`brew install awscli`)
- AWS account with Bedrock model access enabled in `us-east-1`
- IAM user or SSO profile with required permissions

## Step 1: AWS SSO Login (Recommended)

```bash
# Configure SSO profile
aws configure sso --profile <your-profile>

# Login
aws sso login --profile <your-profile>
```

Or configure static credentials (less secure):
```bash
aws configure --profile <your-profile>
```

## Step 2: Required IAM Permissions

The profile needs two permission sets:

### Bedrock Permissions (for Bedrock Image asset generation)

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "bedrock:InvokeModel",
        "bedrock:InvokeModelWithResponseStream",
        "bedrock:ListFoundationModels",
        "bedrock:GetFoundationModel"
      ],
      "Resource": "arn:aws:bedrock:us-east-1::foundation-model/amazon.nova-canvas-v1:0"
    }
  ]
}
```

### IAM Permissions (for managing users/roles)

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "iam:CreateUser",
        "iam:CreateRole",
        "iam:AttachUserPolicy",
        "iam:AttachRolePolicy",
        "iam:CreatePolicy",
        "iam:ListUsers",
        "iam:ListRoles",
        "iam:ListPolicies",
        "iam:GetUser",
        "iam:GetRole",
        "iam:GetPolicy",
        "iam:PutUserPolicy",
        "iam:PutRolePolicy",
        "iam:CreateAccessKey",
        "iam:DeleteAccessKey",
        "iam:ListAccessKeys"
      ],
      "Resource": "*"
    }
  ]
}
```

### Quick Setup (Combined Policy)

Create a single policy `PremiumiOSFullAccess` combining both permission sets. Attach to the IAM user or SSO role.

Or use the IAM MCP server itself to create the policy:
```
Use the IAM MCP server to create a policy called PremiumiOSFullAccess
with Bedrock InvokeModel access to Nova Canvas and IAM user/role management permissions.
```

## Step 3: Verify Configuration

```bash
# Test Bedrock access
aws bedrock list-foundation-models --profile <your-profile> --region us-east-1 --query "modelSummaries[?modelId=='amazon.nova-canvas-v1:0'].modelId"

# Test IAM access
aws iam get-user --profile <your-profile>
```

## Step 4: MCP Server Configuration

Both MCP servers use the AWS profile from your shell. Run `export AWS_PROFILE=<your-profile>` before you start Claude Code, or leave it unset to use your default credentials.

### Bedrock Image MCP

Generates and edits images via Amazon Bedrock. Used by `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (create mode) for icons, illustrations, and onboarding assets.

Tools available (21 total):
- **Nova Canvas:** `generate_image`, `generate_image_with_colors`
- **Stable Diffusion 3.5:** `generate_image_sd35`, `transform_image_sd35`
- **Upscaling:** `upscale_fast`, `upscale_conservative`, `upscale_creative`
- **Editing:** `inpaint_image`, `outpaint_image`, `search_and_replace`, `search_and_recolor`, `remove_object`, `remove_background`
- **Style Control:** `sketch_to_image`, `structure_control`, `style_guide`, `style_transfer`
- **Mask Utilities:** `create_rectangular_mask`, `create_ellipse_mask`, `create_full_mask`

See `references/bedrock-assets.md` for tool usage workflows.

### IAM MCP

Manages AWS IAM users, roles, and policies. Used during setup to create least-privilege access for team members.

Tools available:
- Create/list/manage IAM users
- Create/attach policies
- Manage access keys
- Role assumption setup

### Manual MCP Setup (if not auto-configured by plugin)

```bash
# Add Bedrock Image MCP
claude mcp add-json "bedrock-image" '{"command":"uvx","args":["bedrock-image-mcp-server@latest"],"env":{"AWS_REGION":"us-east-1","FASTMCP_LOG_LEVEL":"ERROR"}}'

# Add IAM MCP
claude mcp add-json "aws-iam" '{"command":"uvx","args":["awslabs.iam-mcp-server@latest"],"env":{"AWS_REGION":"us-east-1","FASTMCP_LOG_LEVEL":"ERROR"}}'
```

## Troubleshooting

| Issue | Fix |
|-------|-----|
| "ExpiredToken" | Run `aws sso login --profile <your-profile>` |
| "AccessDeniedException" on Bedrock | Enable Nova Canvas model in AWS Console → Bedrock → Model access |
| "AccessDenied" on IAM | Attach IAM permissions policy to your user/role |
| MCP server not starting | Ensure `uv` is installed: `brew install uv` |
