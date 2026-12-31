#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
@protocol ExtensionLoader
+(void)extensionWithResourceBaseURL:(NSURL*)url completionHandler:(void (^)(id,NSError*))callback;
@end
@interface Test:NSObject<WKNavigationDelegate>
@end
@implementation Test
- (void)webView:(WKWebView*)web didFinishNavigation:(WKNavigation*)nav {
 NSString *js=[NSString stringWithContentsOfFile:@"test.js" encoding:NSUTF8StringEncoding error:nil];
 js=[js stringByReplacingOccurrencesOfString:@"/*BACKGROUND*/" withString:[NSString stringWithContentsOfFile:@"extension/background.js" encoding:NSUTF8StringEncoding error:nil]];
 [web callAsyncJavaScript:js arguments:@{} inFrame:nil inContentWorld:WKContentWorld.pageWorld completionHandler:^(id val,NSError*err){NSLog(@"%@ %@",val,err);exit(err?1:0);}];
}
@end
int main(){@autoreleasepool{[NSApplication sharedApplication];
 WKWebViewConfiguration *cfg=[WKWebViewConfiguration new];cfg.websiteDataStore=[WKWebsiteDataStore nonPersistentDataStore];
 Test *t=[Test new];WKWebView *w=[[WKWebView alloc]initWithFrame:NSMakeRect(0,0,1200,850) configuration:cfg];w.navigationDelegate=t;
 Class loader=NSClassFromString(@"WKWebExtension");
 if(![loader respondsToSelector:@selector(extensionWithResourceBaseURL:completionHandler:)]){NSLog(@"Extension loader not available");return 3;}
 [loader extensionWithResourceBaseURL:[NSURL fileURLWithPath:@"extension" isDirectory:YES].absoluteURL completionHandler:^(id ext,NSError *err){
   if(!ext||err){NSLog(@"%@",err);exit(1);}
   NSLog(@"WebKit extension: %@ errors: %@",[ext valueForKey:@"displayName"],[ext valueForKey:@"errors"]);
   if([[ext valueForKey:@"errors"] count])exit(1);
   NSURL *url=[NSURL fileURLWithPath:@"FocusRead.html"];[w loadFileURL:url allowingReadAccessToURL:url];
 }];
 dispatch_after(dispatch_time(DISPATCH_TIME_NOW,15*NSEC_PER_SEC),dispatch_get_main_queue(),^{exit(2);});
 [NSApp run];}}
