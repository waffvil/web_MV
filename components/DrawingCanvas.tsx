import React, { useRef, useState, forwardRef, useImperativeHandle } from 'react'
import {
  View,
  PanResponder,
  StyleSheet,
  Dimensions,
} from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { captureRef } from 'react-native-view-shot'

const { width } = Dimensions.get('window')
export const CANVAS_SIZE = width - 40

export type DrawingCanvasHandle = {
  capture: () => Promise<string>
  clear: () => void
  hasStrokes: () => boolean
}

type Props = {
  color: string
  strokeWidth: number
}

const DrawingCanvas = forwardRef<DrawingCanvasHandle, Props>(
  ({ color, strokeWidth }, ref) => {
    const [completedPaths, setCompletedPaths] = useState<
      { d: string; color: string; width: number }[]
    >([])
    const [currentD, setCurrentD] = useState<string>('')
    const viewRef = useRef<View>(null)

    useImperativeHandle(ref, () => ({
      capture: async () => {
        const result = await captureRef(viewRef, {
          format: 'png',
          quality: 1,
          result: 'base64',
        })
        return result
      },
      clear: () => {
        setCompletedPaths([])
        setCurrentD('')
      },
      hasStrokes: () => completedPaths.length > 0,
    }))

    const panResponder = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: ({ nativeEvent: e }) => {
        setCurrentD(`M${e.locationX},${e.locationY}`)
      },
      onPanResponderMove: ({ nativeEvent: e }) => {
        setCurrentD((d) => `${d} L${e.locationX},${e.locationY}`)
      },
      onPanResponderRelease: () => {
        if (currentD) {
          setCompletedPaths((prev) => [
            ...prev,
            { d: currentD, color, width: strokeWidth },
          ])
          setCurrentD('')
        }
      },
    })

    return (
      <View
        ref={viewRef}
        style={styles.canvas}
        {...panResponder.panHandlers}
        collapsable={false}
      >
        <Svg
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          style={StyleSheet.absoluteFill}
        >
          {completedPaths.map((p, i) => (
            <Path
              key={i}
              d={p.d}
              stroke={p.color}
              strokeWidth={p.width}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ))}
          {currentD ? (
            <Path
              d={currentD}
              stroke={color}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ) : null}
        </Svg>
      </View>
    )
  }
)

DrawingCanvas.displayName = 'DrawingCanvas'

export default DrawingCanvas

const styles = StyleSheet.create({
  canvas: {
    width: CANVAS_SIZE,
    height: CANVAS_SIZE,
    backgroundColor: '#FFFDF9',
    borderRadius: 24,
    overflow: 'hidden',
  },
})
