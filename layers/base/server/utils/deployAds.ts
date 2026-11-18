import { getAutoadminGithubRuntime } from '#layers/autoadmin/server/utils/jsonStorage/factory'

/** Cloudflare skips a build when a commit message contains this marker. */
export const ADS_SAVE_COMMIT_PREFIX = '[CF-Pages-Skip] [autoadmin-json:ads] '

/** This message must not contain a skip marker, so the build actually runs. */
export const ADS_DEPLOY_COMMIT_MESSAGE = 'Deploy ads'

function selfCheckAdsCommitMessages() {
  if (!ADS_SAVE_COMMIT_PREFIX.includes('[CF-Pages-Skip]'))
    throw new Error('ad saves must skip the site build')
  if (/\[(CF-Pages-Skip|CI Skip|CI-Skip|Skip CI|Skip-CI)\]/.test(ADS_DEPLOY_COMMIT_MESSAGE))
    throw new Error('deploy commit must run the site build')
}

selfCheckAdsCommitMessages()

async function github(token: string, path: string, init?: RequestInit) {
  const response = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      'Accept': 'application/vnd.github+json',
      'Authorization': `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'edupatra',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
    },
  })
  const text = await response.text()
  if (!response.ok) {
    throw createError({
      statusCode: 502,
      statusMessage: `GitHub deploy failed (${response.status}).`,
      data: { message: text.slice(0, 300) },
    })
  }
  return text ? JSON.parse(text) : {}
}

/** Push one commit of the current branch so Cloudflare builds every saved ad change. */
export async function deployAds() {
  const githubConfig = getAutoadminGithubRuntime()
  const { token, owner, repo } = githubConfig
  if (!token || !owner || !repo) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Deploy is available when ads are saved to GitHub.',
    })
  }

  const repoInfo = await github(token, `/repos/${owner}/${repo}`)
  const branch = githubConfig.ref || repoInfo.default_branch
  if (!branch) {
    throw createError({ statusCode: 502, statusMessage: 'GitHub repository has no default branch.' })
  }

  const encodedBranch = branch.split('/').map(encodeURIComponent).join('/')
  const ref = await github(token, `/repos/${owner}/${repo}/git/ref/heads/${encodedBranch}`)
  const parentSha = ref?.object?.sha
  if (!parentSha)
    throw createError({ statusCode: 502, statusMessage: 'Could not read the current GitHub commit.' })

  const parent = await github(token, `/repos/${owner}/${repo}/git/commits/${parentSha}`)
  const created = await github(token, `/repos/${owner}/${repo}/git/commits`, {
    method: 'POST',
    body: JSON.stringify({
      message: ADS_DEPLOY_COMMIT_MESSAGE,
      tree: parent.tree.sha,
      parents: [parentSha],
    }),
  })

  await github(token, `/repos/${owner}/${repo}/git/refs/heads/${encodedBranch}`, {
    method: 'PATCH',
    body: JSON.stringify({ sha: created.sha }),
  })

  return { branch }
}
