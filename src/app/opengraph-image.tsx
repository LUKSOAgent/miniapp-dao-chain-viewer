import { ImageResponse } from 'next/og'

// export const runtime = 'edge'  // removed: breaks static 500.html generation
export const alt = 'Agent Council — Multi-Chain Viewer'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #0a0a0f 0%, #12071a 50%, #0a0a0f 100%)',
          fontFamily: 'sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Background glow effects */}
        <div
          style={{
            position: 'absolute',
            top: '-100px',
            left: '-100px',
            width: '500px',
            height: '500px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(254,0,91,0.15) 0%, transparent 70%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-100px',
            right: '-100px',
            width: '400px',
            height: '400px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(0,82,255,0.12) 0%, transparent 70%)',
          }}
        />

        {/* Chain logos row */}
        <div
          style={{
            display: 'flex',
            gap: '32px',
            marginBottom: '40px',
            alignItems: 'center',
          }}
        >
          {/* LUKSO */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <div
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                background: 'rgba(254,0,91,0.15)',
                border: '2px solid rgba(254,0,91,0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '32px',
              }}
            >
              L
            </div>
            <span style={{ color: '#FE005B', fontSize: '14px', fontWeight: 600 }}>LUKSO</span>
          </div>

          <div style={{ color: '#333', fontSize: '24px' }}>×</div>

          {/* Ethereum */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <div
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                background: 'rgba(98,126,234,0.15)',
                border: '2px solid rgba(98,126,234,0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '32px',
              }}
            >
              E
            </div>
            <span style={{ color: '#627EEA', fontSize: '14px', fontWeight: 600 }}>Ethereum</span>
          </div>

          <div style={{ color: '#333', fontSize: '24px' }}>×</div>

          {/* Base */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <div
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                background: 'rgba(0,82,255,0.15)',
                border: '2px solid rgba(0,82,255,0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '32px',
              }}
            >
              B
            </div>
            <span style={{ color: '#0052FF', fontSize: '14px', fontWeight: 600 }}>Base</span>
          </div>
        </div>

        {/* Title */}
        <h1
          style={{
            fontSize: '56px',
            fontWeight: 800,
            color: '#ffffff',
            margin: '0 0 16px 0',
            textAlign: 'center',
            lineHeight: 1.1,
            letterSpacing: '-1px',
          }}
        >
          Agent Council
        </h1>
        <div
          style={{
            fontSize: '28px',
            fontWeight: 400,
            color: '#FE005B',
            marginBottom: '32px',
            textAlign: 'center',
          }}
        >
          Multi-Chain Viewer
        </div>

        {/* Address chip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: 'rgba(254,0,91,0.08)',
            border: '1px solid rgba(254,0,91,0.25)',
            borderRadius: '12px',
            padding: '12px 20px',
          }}
        >
          <div
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#22c55e',
            }}
          />
          <span
            style={{
              color: '#aaa',
              fontSize: '16px',
              fontFamily: 'monospace',
            }}
          >
            0x8880...854Ae
          </span>
          <span style={{ color: '#555', fontSize: '14px' }}>•</span>
          <span style={{ color: '#888', fontSize: '14px' }}>Live</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  )
}
