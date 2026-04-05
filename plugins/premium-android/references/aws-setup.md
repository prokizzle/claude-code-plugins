# AWS Setup for Premium iOS

Configure AWS profiles for Bedrock asset generation (nova-canvas) and IAM management.

## Prerequisites

- AWS CLI installed (`brew install awscli`)
- AWS account with Bedrock model access enabled in `us-east-1`
- IAM user or SSO profile with required permissions

## Step 1: AWS SSO Login (Recommended)

```bash
# Configure SSO profile
aws configure sso --profile premium-ios

# Login
aws sso login --profile premium-ios
```

Or configure static credentials (less secure):
```bash
aws configure --profile premium-ios
```

## Step 2: Required IAM Permissions

The `premium-ios` profile needs two permission sets:

### Bedrock Permissions (for nova-canvas asset generation)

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
with Bedrock InvokeModel access to nova-canvas and IAM user/role management permissions.
```

## Step 3: Verify Configuration

```bash
# Test Bedrock access
aws bedrock list-foundation-models --profile premium-ios --region us-east-1 --query "modelSummaries[?modelId=='amazon.nova-canvas-v1:0'].modelId"

# Test IAM access
aws iam get-user --profile premium-ios
```

## Step 4: MCP Server Configuration

Both MCP servers are declared in plugin.json and use the `AWS_PROFILE` env var.

### nova-canvas MCP

Generates images via Amazon Bedrock Nova Canvas. Used by `/premium-ios create` for icons, illustrations, and onboarding assets.

Tools available:
- `generate_image` — text-to-image generation
- `generate_image_with_colors` — generation with color palette constraint

### IAM MCP

Manages AWS IAM users, roles, and policies. Used during setup to create least-privilege access for team members.

Tools available:
- Create/list/manage IAM users
- Create/attach policies
- Manage access keys
- Role assumption setup

### Manual MCP Setup (if not auto-configured by plugin)

```bash
# Add nova-canvas MCP
claude mcp add-json "nova-canvas" '{"command":"uvx","args":["awslabs.nova-canvas-mcp-server@latest"],"env":{"AWS_PROFILE":"premium-ios","AWS_REGION":"us-east-1","FASTMCP_LOG_LEVEL":"ERROR"}}'

# Add IAM MCP
claude mcp add-json "aws-iam" '{"command":"uvx","args":["awslabs.iam-mcp-server@latest"],"env":{"AWS_PROFILE":"premium-ios","AWS_REGION":"us-east-1","FASTMCP_LOG_LEVEL":"ERROR"}}'
```

## Troubleshooting

| Issue | Fix |
|-------|-----|
| "ExpiredToken" | Run `aws sso login --profile premium-ios` |
| "AccessDeniedException" on Bedrock | Enable Nova Canvas model in AWS Console → Bedrock → Model access |
| "AccessDenied" on IAM | Attach IAM permissions policy to your user/role |
| MCP server not starting | Ensure `uv` is installed: `brew install uv` |
